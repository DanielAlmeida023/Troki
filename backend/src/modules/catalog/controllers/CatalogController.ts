import { CreateItemUseCase, CreateItemSchema } from "../usecases/CreateItemUseCase.js";
import { ICatalogRepository } from "../repositories/ICatalogRepository.js";

export class CatalogController {
  constructor(
    private createItemUseCase: CreateItemUseCase,
    private catalogRepo: ICatalogRepository
  ) {}

  public async create(body: unknown) {
    const dto = CreateItemSchema.parse(body);
    return await this.createItemUseCase.execute(dto);
  }

  public async getById(id: string) {
    return await this.catalogRepo.findById(id);
  }

  public async search(query: unknown) {
    return await this.catalogRepo.search(query as Parameters<ICatalogRepository['search']>[0]);
  }
}
