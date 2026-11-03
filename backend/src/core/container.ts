import type pg from 'pg';
import { IdentityAuthService } from '../modules/auth/IdentityAuthService.js';
import { GoogleOIDCAdapter } from '../modules/auth/adapters/GoogleOIDCAdapter.js';
import type { IIdentityVerifier } from '../modules/auth/domain/identity.js';
import { CatalogManagementService } from '../modules/catalog/CatalogManagementService.js';
import { ImageService } from '../modules/catalog/ImageService.js';
import { ItemLifecycleWorker } from '../modules/catalog/ItemLifecycleWorker.js';
import type { IImageStorage } from '../modules/catalog/domain/IImageStorage.js';
import { PostgresItemRepository } from '../modules/catalog/infrastructure/PostgresItemRepository.js';
import { WebPImageSanitizer } from '../modules/catalog/infrastructure/WebPImageSanitizer.js';
import {
  LocalImageStorage,
  SupabaseImageStorage,
} from '../modules/catalog/infrastructure/ImageStorage.js';
import { NeedsManagementService } from '../modules/needs/NeedsManagementService.js';
import { PostgresNeedRepository } from '../modules/needs/infrastructure/PostgresNeedRepository.js';
import { CatalogDiscoveryService } from '../modules/search/CatalogDiscoveryService.js';
import { PostgresSearchRepository } from '../modules/search/infrastructure/PostgresSearchRepository.js';
import { PostgresValuationEngine } from '../modules/valuation/infrastructure/PostgresValuationEngine.js';
import { systemClock, type Clock } from '../shared/clock.js';
import type { IWalletServiceContract } from '../shared/contracts/exchange-contracts.js';
import type { ITransactionalEscrowPort } from '../shared/contracts/integration-contracts.js';
import { PostgresUnitOfWork } from '../shared/db/supabase-admin.js';
import {
  MockEscrowService,
  MockWalletService,
  UnavailableEscrow,
  UnavailableWallet,
} from './integration-adapters.js';

// Dev 2 Modules & In-Memory / Postgres Components
import { InMemoryUnitOfWork, AsyncLockManager } from '../shared/db/unit-of-work.js';
import { Ed25519QRSigner } from '../shared/crypto/ed25519-utils.js';
import { InMemoryItemStockReader } from '../shared/adapters/in-memory-item-stock-reader.js';

import { InMemoryWalletRepository, InMemoryLedgerRepository } from '../modules/wallet/repositories/InMemoryWalletRepository.js';
import { TrokilinesLedgerService } from '../modules/wallet/usecases/WalletOperationsUseCase.js';
import { CreditSeedBonusUseCase } from '../modules/wallet/usecases/CreditSeedBonusUseCase.js';
import { GetWalletBalanceUseCase } from '../modules/wallet/usecases/GetWalletBalanceUseCase.js';
import { WalletController } from '../modules/wallet/controllers/WalletController.js';

import { InMemoryEscrowRepository, InMemoryFifoQueueRepository } from '../modules/escrow/repositories/InMemoryEscrowRepository.js';
import { RequestItemEscrowUseCase } from '../modules/escrow/usecases/RequestItemEscrowUseCase.js';
import { AcceptNeedOfferEscrowUseCase } from '../modules/escrow/usecases/AcceptNeedOfferEscrowUseCase.js';
import { CancelEscrowUseCase } from '../modules/escrow/usecases/CancelEscrowUseCase.js';
import { ProcessExpiredEscrowsUseCase } from '../modules/escrow/usecases/ProcessExpiredEscrowsUseCase.js';
import { EscrowServiceFacade } from '../modules/escrow/usecases/EscrowServiceFacade.js';
import { EscrowController } from '../modules/escrow/controllers/EscrowController.js';

import { InMemoryMeetingRepository, InMemorySafePointRepository } from '../modules/coordination/repositories/InMemoryMeetingRepository.js';
import { ProposeMeetingUseCase } from '../modules/coordination/usecases/ProposeMeetingUseCase.js';
import { AcceptMeetingUseCase } from '../modules/coordination/usecases/AcceptMeetingUseCase.js';
import { UpdateMeetingStatusUseCase } from '../modules/coordination/usecases/UpdateMeetingStatusUseCase.js';
import { GetMeetingDetailsUseCase } from '../modules/coordination/usecases/GetMeetingDetailsUseCase.js';
import { MeetingController } from '../modules/coordination/controllers/MeetingController.js';

import { TotemCheckinUseCase } from '../modules/verification/usecases/TotemCheckinUseCase.js';
import { GenerateDynamicQRUseCase } from '../modules/verification/usecases/GenerateDynamicQRUseCase.js';
import { RedeemQRCodeUseCase } from '../modules/verification/usecases/RedeemQRCodeUseCase.js';
import { RejectPresencialDeliveryUseCase } from '../modules/verification/usecases/RejectPresencialDeliveryUseCase.js';
import { VerificationController } from '../modules/verification/controllers/VerificationController.js';

import { InMemoryImpactRepository } from '../modules/gamification/repositories/InMemoryImpactRepository.js';
import { ImpactGamificationService } from '../modules/gamification/usecases/ImpactGamificationService.js';
import { GetUserImpactUseCase } from '../modules/gamification/usecases/GetUserImpactUseCase.js';
import { GetKioskMetricsUseCase } from '../modules/gamification/usecases/GetKioskMetricsUseCase.js';
import { GenerateCertificateUseCase } from '../modules/gamification/usecases/GenerateCertificateUseCase.js';
import { GamificationController } from '../modules/gamification/controllers/GamificationController.js';

import { InMemoryGovernanceRepository } from '../modules/governance/repositories/InMemoryGovernanceRepository.js';
import { ProcessGhostingUseCase } from '../modules/governance/usecases/ProcessGhostingUseCase.js';
import { SubmitReportUseCase } from '../modules/governance/usecases/SubmitReportUseCase.js';
import { ResolveDisputeUseCase } from '../modules/governance/usecases/ResolveDisputeUseCase.js';
import { GovernanceController } from '../modules/governance/controllers/GovernanceController.js';

export interface ContainerOptions {
  pool?: pg.Pool;
  googleClientId?: string;
  clock?: Clock;
  identity?: IIdentityVerifier;
  escrow?: ITransactionalEscrowPort;
  wallet?: IWalletServiceContract;
  storage?: IImageStorage;
  simulation?: boolean;
}

export interface AppContainer {
  uow: InMemoryUnitOfWork;
  lockManager: AsyncLockManager;
  qrSigner: Ed25519QRSigner;
  itemStockReader: InMemoryItemStockReader;

  walletRepo: InMemoryWalletRepository;
  ledgerRepo: InMemoryLedgerRepository;
  escrowRepo: InMemoryEscrowRepository;
  fifoRepo: InMemoryFifoQueueRepository;
  meetingRepo: InMemoryMeetingRepository;
  safePointRepo: InMemorySafePointRepository;
  impactRepo: InMemoryImpactRepository;
  govRepo: InMemoryGovernanceRepository;

  walletService: TrokilinesLedgerService;
  escrowFacade: EscrowServiceFacade;
  gamificationService: ImpactGamificationService;

  creditSeedBonusUseCase: CreditSeedBonusUseCase;
  getWalletBalanceUseCase: GetWalletBalanceUseCase;
  requestItemEscrowUseCase: RequestItemEscrowUseCase;
  acceptNeedOfferEscrowUseCase: AcceptNeedOfferEscrowUseCase;
  cancelEscrowUseCase: CancelEscrowUseCase;
  processExpiredEscrowsUseCase: ProcessExpiredEscrowsUseCase;
  proposeMeetingUseCase: ProposeMeetingUseCase;
  acceptMeetingUseCase: AcceptMeetingUseCase;
  updateMeetingStatusUseCase: UpdateMeetingStatusUseCase;
  getMeetingDetailsUseCase: GetMeetingDetailsUseCase;
  totemCheckinUseCase: TotemCheckinUseCase;
  generateDynamicQRUseCase: GenerateDynamicQRUseCase;
  redeemQRCodeUseCase: RedeemQRCodeUseCase;
  rejectPresencialDeliveryUseCase: RejectPresencialDeliveryUseCase;
  getUserImpactUseCase: GetUserImpactUseCase;
  getKioskMetricsUseCase: GetKioskMetricsUseCase;
  generateCertificateUseCase: GenerateCertificateUseCase;
  processGhostingUseCase: ProcessGhostingUseCase;
  submitReportUseCase: SubmitReportUseCase;
  resolveDisputeUseCase: ResolveDisputeUseCase;

  walletController: WalletController;
  escrowController: EscrowController;
  meetingController: MeetingController;
  verificationController: VerificationController;
  gamificationController: GamificationController;
  governanceController: GovernanceController;
}

export function createInMemoryContainer(): AppContainer {
  const lockManager = new AsyncLockManager();
  const uow = new InMemoryUnitOfWork(lockManager);
  const qrSigner = new Ed25519QRSigner();
  const itemStockReader = new InMemoryItemStockReader();

  const walletRepo = new InMemoryWalletRepository();
  const ledgerRepo = new InMemoryLedgerRepository();
  const escrowRepo = new InMemoryEscrowRepository();
  const fifoRepo = new InMemoryFifoQueueRepository();
  const meetingRepo = new InMemoryMeetingRepository();
  const safePointRepo = new InMemorySafePointRepository();
  const impactRepo = new InMemoryImpactRepository();
  const govRepo = new InMemoryGovernanceRepository();

  const walletService = new TrokilinesLedgerService(walletRepo, ledgerRepo, uow);
  const gamificationService = new ImpactGamificationService(impactRepo, itemStockReader);

  const requestItemEscrowUseCase = new RequestItemEscrowUseCase(
    escrowRepo,
    fifoRepo,
    walletService,
    itemStockReader,
    lockManager,
  );
  const acceptNeedOfferEscrowUseCase = new AcceptNeedOfferEscrowUseCase(
    escrowRepo,
    walletService,
  );
  const cancelEscrowUseCase = new CancelEscrowUseCase(
    escrowRepo,
    fifoRepo,
    walletService,
    itemStockReader,
    meetingRepo,
  );
  const processExpiredEscrowsUseCase = new ProcessExpiredEscrowsUseCase(
    escrowRepo,
    walletService,
    itemStockReader,
  );
  const escrowFacade = new EscrowServiceFacade(
    requestItemEscrowUseCase,
    acceptNeedOfferEscrowUseCase,
    escrowRepo,
  );

  const proposeMeetingUseCase = new ProposeMeetingUseCase(
    meetingRepo,
    safePointRepo,
    escrowRepo,
  );
  const acceptMeetingUseCase = new AcceptMeetingUseCase(
    meetingRepo,
    safePointRepo,
    escrowRepo,
  );
  const updateMeetingStatusUseCase = new UpdateMeetingStatusUseCase(
    meetingRepo,
    escrowRepo,
  );
  const getMeetingDetailsUseCase = new GetMeetingDetailsUseCase(
    meetingRepo,
    safePointRepo,
  );

  const totemCheckinUseCase = new TotemCheckinUseCase(
    escrowRepo,
    meetingRepo,
    safePointRepo,
  );
  const generateDynamicQRUseCase = new GenerateDynamicQRUseCase(
    escrowRepo,
    qrSigner,
  );
  const redeemQRCodeUseCase = new RedeemQRCodeUseCase(
    escrowRepo,
    walletService,
    qrSigner,
    generateDynamicQRUseCase,
    gamificationService,
  );
  const rejectPresencialDeliveryUseCase = new RejectPresencialDeliveryUseCase(
    escrowRepo,
    walletService,
  );

  const creditSeedBonusUseCase = new CreditSeedBonusUseCase(
    walletRepo,
    ledgerRepo,
    uow,
  );
  const getWalletBalanceUseCase = new GetWalletBalanceUseCase(
    walletRepo,
    ledgerRepo,
  );

  const getUserImpactUseCase = new GetUserImpactUseCase(impactRepo);
  const getKioskMetricsUseCase = new GetKioskMetricsUseCase(impactRepo);
  const generateCertificateUseCase = new GenerateCertificateUseCase(impactRepo);

  const processGhostingUseCase = new ProcessGhostingUseCase(
    escrowRepo,
    meetingRepo,
    walletService,
    govRepo,
  );
  const submitReportUseCase = new SubmitReportUseCase(govRepo, escrowRepo);
  const resolveDisputeUseCase = new ResolveDisputeUseCase(
    govRepo,
    escrowRepo,
    walletService,
  );

  const walletController = new WalletController(
    getWalletBalanceUseCase,
    creditSeedBonusUseCase,
  );
  const escrowController = new EscrowController(
    requestItemEscrowUseCase,
    acceptNeedOfferEscrowUseCase,
    cancelEscrowUseCase,
    escrowRepo,
  );
  const meetingController = new MeetingController(
    proposeMeetingUseCase,
    acceptMeetingUseCase,
    updateMeetingStatusUseCase,
    getMeetingDetailsUseCase,
    safePointRepo,
  );
  const verificationController = new VerificationController(
    totemCheckinUseCase,
    generateDynamicQRUseCase,
    redeemQRCodeUseCase,
    rejectPresencialDeliveryUseCase,
  );
  const gamificationController = new GamificationController(
    getUserImpactUseCase,
    getKioskMetricsUseCase,
    generateCertificateUseCase,
  );
  const governanceController = new GovernanceController(
    processGhostingUseCase,
    submitReportUseCase,
    resolveDisputeUseCase,
    govRepo,
  );

  return {
    uow,
    lockManager,
    qrSigner,
    itemStockReader,
    walletRepo,
    ledgerRepo,
    escrowRepo,
    fifoRepo,
    meetingRepo,
    safePointRepo,
    impactRepo,
    govRepo,
    walletService,
    escrowFacade,
    gamificationService,
    creditSeedBonusUseCase,
    getWalletBalanceUseCase,
    requestItemEscrowUseCase,
    acceptNeedOfferEscrowUseCase,
    cancelEscrowUseCase,
    processExpiredEscrowsUseCase,
    proposeMeetingUseCase,
    acceptMeetingUseCase,
    updateMeetingStatusUseCase,
    getMeetingDetailsUseCase,
    totemCheckinUseCase,
    generateDynamicQRUseCase,
    redeemQRCodeUseCase,
    rejectPresencialDeliveryUseCase,
    getUserImpactUseCase,
    getKioskMetricsUseCase,
    generateCertificateUseCase,
    processGhostingUseCase,
    submitReportUseCase,
    resolveDisputeUseCase,
    walletController,
    escrowController,
    meetingController,
    verificationController,
    gamificationController,
    governanceController,
  };
}

export interface PostgresContainer {
  db: PostgresUnitOfWork;
  valuation: PostgresValuationEngine;
  simulation: boolean;
  integrationMode: 'simulation' | 'configured' | 'unavailable';
  auth: IdentityAuthService;
  catalog: CatalogManagementService;
  images: ImageService;
  needs: NeedsManagementService;
  search: CatalogDiscoveryService;
  expiry: ItemLifecycleWorker;
  escrowPort: ITransactionalEscrowPort;
  walletService: IWalletServiceContract;
  walletController: WalletController;
  escrowController: EscrowController;
  meetingController: MeetingController;
  verificationController: VerificationController;
  gamificationController: GamificationController;
  governanceController: GovernanceController;
}

// Function overload declarations for seamless type compatibility
export function createContainer(): AppContainer;
export function createContainer(options: ContainerOptions): PostgresContainer;
export function createContainer(options?: ContainerOptions): AppContainer | PostgresContainer {
  if (!options || !options.pool) {
    return createInMemoryContainer();
  }

  const clock = options.clock ?? systemClock;
  const db = new PostgresUnitOfWork(options.pool);
  const valuation = new PostgresValuationEngine(db);

  const catalog = new CatalogManagementService(
    db,
    (tx) => new PostgresItemRepository(tx),
    valuation,
    clock,
  );

  const escrow =
    options.escrow ??
    (options.simulation ? new MockEscrowService() : new UnavailableEscrow());

  const wallet =
    options.wallet ??
    (options.simulation ? new MockWalletService() : new UnavailableWallet());

  const storage = options.storage ?? new LocalImageStorage('.local/images');
  const auth = new IdentityAuthService(
    db,
    options.identity ?? new GoogleOIDCAdapter(options.googleClientId ?? 'troki'),
    clock,
  );

  // In-memory services for controllers and HTTP routes
  const dev2InMemory = createInMemoryContainer();

  return {
    db,
    valuation,
    simulation: options.simulation ?? false,
    integrationMode: options.simulation
      ? 'simulation'
      : escrow && !(escrow instanceof UnavailableEscrow) && wallet && !(wallet instanceof UnavailableWallet)
        ? 'configured'
        : 'unavailable',
    auth,
    catalog,
    images: new ImageService(db, storage, new WebPImageSanitizer(), clock),
    needs: new NeedsManagementService(
      db,
      (tx) => new PostgresNeedRepository(tx),
      valuation,
      escrow,
      clock,
      auth,
    ),
    search: new CatalogDiscoveryService(
      db,
      (tx) => new PostgresSearchRepository(tx, clock.now()),
      wallet,
    ),
    expiry: new ItemLifecycleWorker(db, clock),

    // Dev 2 Controllers & Ports
    escrowPort: escrow,
    walletService: wallet,
    walletController: dev2InMemory.walletController,
    escrowController: dev2InMemory.escrowController,
    meetingController: dev2InMemory.meetingController,
    verificationController: dev2InMemory.verificationController,
    gamificationController: dev2InMemory.gamificationController,
    governanceController: dev2InMemory.governanceController,
  };
}

export type Container = PostgresContainer;

export function storageFromEnvironment(env: NodeJS.ProcessEnv): IImageStorage {
  if (env.STORAGE_DRIVER === 'supabase') {
    if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)
      throw new Error('SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY son obligatorios.');
    if (env.NODE_ENV === 'production' && new URL(env.SUPABASE_URL).protocol !== 'https:')
      throw new Error('Supabase Storage requiere HTTPS en producción.');
    return new SupabaseImageStorage(
      env.SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
      env.SUPABASE_STORAGE_BUCKET,
    );
  }
  if (env.NODE_ENV === 'production')
    throw new Error('En producción se requiere STORAGE_DRIVER=supabase.');
  return new LocalImageStorage(env.IMAGE_DIRECTORY ?? '.local/images');
}
