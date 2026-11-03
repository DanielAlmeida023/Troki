import { InMemoryUnitOfWork, AsyncLockManager } from "../shared/db/unit-of-work.js";
import { Ed25519QRSigner } from "../shared/crypto/ed25519-utils.js";
import { InMemoryItemStockReader } from "../shared/adapters/in-memory-item-stock-reader.js";

// Wallet
import { InMemoryWalletRepository, InMemoryLedgerRepository } from "../modules/wallet/repositories/InMemoryWalletRepository.js";
import { TrokilinesLedgerService } from "../modules/wallet/usecases/WalletOperationsUseCase.js";
import { CreditSeedBonusUseCase } from "../modules/wallet/usecases/CreditSeedBonusUseCase.js";
import { GetWalletBalanceUseCase } from "../modules/wallet/usecases/GetWalletBalanceUseCase.js";
import { WalletController } from "../modules/wallet/controllers/WalletController.js";

// Escrow
import { InMemoryEscrowRepository, InMemoryFifoQueueRepository } from "../modules/escrow/repositories/InMemoryEscrowRepository.js";
import { RequestItemEscrowUseCase } from "../modules/escrow/usecases/RequestItemEscrowUseCase.js";
import { AcceptNeedOfferEscrowUseCase } from "../modules/escrow/usecases/AcceptNeedOfferEscrowUseCase.js";
import { CancelEscrowUseCase } from "../modules/escrow/usecases/CancelEscrowUseCase.js";
import { ProcessExpiredEscrowsUseCase } from "../modules/escrow/usecases/ProcessExpiredEscrowsUseCase.js";
import { EscrowServiceFacade } from "../modules/escrow/usecases/EscrowServiceFacade.js";
import { EscrowController } from "../modules/escrow/controllers/EscrowController.js";

// Coordination
import { InMemoryMeetingRepository, InMemorySafePointRepository } from "../modules/coordination/repositories/InMemoryMeetingRepository.js";
import { ProposeMeetingUseCase } from "../modules/coordination/usecases/ProposeMeetingUseCase.js";
import { AcceptMeetingUseCase } from "../modules/coordination/usecases/AcceptMeetingUseCase.js";
import { UpdateMeetingStatusUseCase } from "../modules/coordination/usecases/UpdateMeetingStatusUseCase.js";
import { GetMeetingDetailsUseCase } from "../modules/coordination/usecases/GetMeetingDetailsUseCase.js";
import { MeetingController } from "../modules/coordination/controllers/MeetingController.js";

// Verification
import { TotemCheckinUseCase } from "../modules/verification/usecases/TotemCheckinUseCase.js";
import { GenerateDynamicQRUseCase } from "../modules/verification/usecases/GenerateDynamicQRUseCase.js";
import { RedeemQRCodeUseCase } from "../modules/verification/usecases/RedeemQRCodeUseCase.js";
import { RejectPresencialDeliveryUseCase } from "../modules/verification/usecases/RejectPresencialDeliveryUseCase.js";
import { VerificationController } from "../modules/verification/controllers/VerificationController.js";

// Gamification
import { InMemoryImpactRepository } from "../modules/gamification/repositories/InMemoryImpactRepository.js";
import { ImpactGamificationService } from "../modules/gamification/usecases/ImpactGamificationService.js";
import { GetUserImpactUseCase } from "../modules/gamification/usecases/GetUserImpactUseCase.js";
import { GetKioskMetricsUseCase } from "../modules/gamification/usecases/GetKioskMetricsUseCase.js";
import { GenerateCertificateUseCase } from "../modules/gamification/usecases/GenerateCertificateUseCase.js";
import { GamificationController } from "../modules/gamification/controllers/GamificationController.js";

// Governance
import { InMemoryGovernanceRepository } from "../modules/governance/repositories/InMemoryGovernanceRepository.js";
import { ProcessGhostingUseCase } from "../modules/governance/usecases/ProcessGhostingUseCase.js";
import { SubmitReportUseCase } from "../modules/governance/usecases/SubmitReportUseCase.js";
import { ResolveDisputeUseCase } from "../modules/governance/usecases/ResolveDisputeUseCase.js";
import { GovernanceController } from "../modules/governance/controllers/GovernanceController.js";

export interface AppContainer {
  uow: InMemoryUnitOfWork;
  lockManager: AsyncLockManager;
  qrSigner: Ed25519QRSigner;
  itemStockReader: InMemoryItemStockReader;

  // Repositories
  walletRepo: InMemoryWalletRepository;
  ledgerRepo: InMemoryLedgerRepository;
  escrowRepo: InMemoryEscrowRepository;
  fifoRepo: InMemoryFifoQueueRepository;
  meetingRepo: InMemoryMeetingRepository;
  safePointRepo: InMemorySafePointRepository;
  impactRepo: InMemoryImpactRepository;
  govRepo: InMemoryGovernanceRepository;

  // Services
  walletService: TrokilinesLedgerService;
  escrowFacade: EscrowServiceFacade;
  gamificationService: ImpactGamificationService;

  // Use cases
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

  // Controllers
  walletController: WalletController;
  escrowController: EscrowController;
  meetingController: MeetingController;
  verificationController: VerificationController;
  gamificationController: GamificationController;
  governanceController: GovernanceController;
}

export function createContainer(): AppContainer {
  const lockManager = new AsyncLockManager();
  const uow = new InMemoryUnitOfWork(lockManager);
  const qrSigner = new Ed25519QRSigner();
  const itemStockReader = new InMemoryItemStockReader();

  // Repositories
  const walletRepo = new InMemoryWalletRepository();
  const ledgerRepo = new InMemoryLedgerRepository();
  const escrowRepo = new InMemoryEscrowRepository();
  const fifoRepo = new InMemoryFifoQueueRepository();
  const meetingRepo = new InMemoryMeetingRepository();
  const safePointRepo = new InMemorySafePointRepository();
  const impactRepo = new InMemoryImpactRepository();
  const govRepo = new InMemoryGovernanceRepository();

  // Core Services
  const walletService = new TrokilinesLedgerService(walletRepo, ledgerRepo, uow);
  const gamificationService = new ImpactGamificationService(impactRepo, itemStockReader);

  // Escrow Use Cases
  const requestItemEscrowUseCase = new RequestItemEscrowUseCase(
    escrowRepo,
    fifoRepo,
    walletService,
    itemStockReader,
    lockManager
  );
  const acceptNeedOfferEscrowUseCase = new AcceptNeedOfferEscrowUseCase(
    escrowRepo,
    walletService
  );
  const cancelEscrowUseCase = new CancelEscrowUseCase(
    escrowRepo,
    fifoRepo,
    walletService,
    itemStockReader,
    meetingRepo
  );
  const processExpiredEscrowsUseCase = new ProcessExpiredEscrowsUseCase(
    escrowRepo,
    walletService,
    itemStockReader
  );

  const escrowFacade = new EscrowServiceFacade(
    requestItemEscrowUseCase,
    acceptNeedOfferEscrowUseCase,
    escrowRepo
  );

  // Coordination Use Cases
  const proposeMeetingUseCase = new ProposeMeetingUseCase(
    meetingRepo,
    safePointRepo,
    escrowRepo
  );
  const acceptMeetingUseCase = new AcceptMeetingUseCase(
    meetingRepo,
    safePointRepo,
    escrowRepo
  );
  const updateMeetingStatusUseCase = new UpdateMeetingStatusUseCase(
    meetingRepo,
    escrowRepo
  );
  const getMeetingDetailsUseCase = new GetMeetingDetailsUseCase(
    meetingRepo,
    safePointRepo
  );

  // Verification Use Cases
  const totemCheckinUseCase = new TotemCheckinUseCase(
    escrowRepo,
    meetingRepo,
    safePointRepo
  );
  const generateDynamicQRUseCase = new GenerateDynamicQRUseCase(
    escrowRepo,
    qrSigner
  );
  const redeemQRCodeUseCase = new RedeemQRCodeUseCase(
    escrowRepo,
    walletService,
    qrSigner,
    generateDynamicQRUseCase,
    gamificationService
  );
  const rejectPresencialDeliveryUseCase = new RejectPresencialDeliveryUseCase(
    escrowRepo,
    walletService
  );

  // Wallet Use Cases
  const creditSeedBonusUseCase = new CreditSeedBonusUseCase(
    walletRepo,
    ledgerRepo,
    uow
  );
  const getWalletBalanceUseCase = new GetWalletBalanceUseCase(
    walletRepo,
    ledgerRepo
  );

  // Gamification Use Cases
  const getUserImpactUseCase = new GetUserImpactUseCase(impactRepo);
  const getKioskMetricsUseCase = new GetKioskMetricsUseCase(impactRepo);
  const generateCertificateUseCase = new GenerateCertificateUseCase(impactRepo);

  // Governance Use Cases
  const processGhostingUseCase = new ProcessGhostingUseCase(
    escrowRepo,
    meetingRepo,
    walletService,
    govRepo
  );
  const submitReportUseCase = new SubmitReportUseCase(govRepo, escrowRepo);
  const resolveDisputeUseCase = new ResolveDisputeUseCase(
    govRepo,
    escrowRepo,
    walletService
  );

  // Controllers
  const walletController = new WalletController(
    getWalletBalanceUseCase,
    creditSeedBonusUseCase
  );
  const escrowController = new EscrowController(
    requestItemEscrowUseCase,
    acceptNeedOfferEscrowUseCase,
    cancelEscrowUseCase,
    escrowRepo
  );
  const meetingController = new MeetingController(
    proposeMeetingUseCase,
    acceptMeetingUseCase,
    updateMeetingStatusUseCase,
    getMeetingDetailsUseCase,
    safePointRepo
  );
  const verificationController = new VerificationController(
    totemCheckinUseCase,
    generateDynamicQRUseCase,
    redeemQRCodeUseCase,
    rejectPresencialDeliveryUseCase
  );
  const gamificationController = new GamificationController(
    getUserImpactUseCase,
    getKioskMetricsUseCase,
    generateCertificateUseCase
  );
  const governanceController = new GovernanceController(
    processGhostingUseCase,
    submitReportUseCase,
    resolveDisputeUseCase,
    govRepo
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
