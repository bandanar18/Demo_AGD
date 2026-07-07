import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RegisterReferenceDto } from './dto/sidunea.dto';
import { SiduneaReference } from './entities/sidunea-reference.entity';

@Injectable()
export class SiduneaService {
  constructor(
    @InjectRepository(SiduneaReference) private readonly referenceRepo: Repository<SiduneaReference>,
  ) {}

  async getReferencesByOperation(operationId: string) {
    const opId = parseInt(operationId, 10);
    return this.referenceRepo
      .createQueryBuilder('r')
      .where('r.import_operation_id = :opId OR r.export_operation_id = :opId', { opId })
      .orderBy('r.recordedAt', 'DESC')
      .getMany();
  }

  async registerReference(providerId: number | string, operatorId: number | string, dto: RegisterReferenceDto) {
    const newRef = this.referenceRepo.create({
      importOperationId: dto.operationType === 'import' ? parseInt(dto.operationId, 10) : null,
      exportOperationId: dto.operationType === 'export' ? parseInt(dto.operationId, 10) : null,
      referenceType: dto.referenceType,
      referenceNumber: dto.referenceNumber ?? null,
      statusCode: 'draft',
      isOfficial: false,
      payload: dto.payload ?? {},
      recordedBy: Number(operatorId),
    });

    return this.referenceRepo.save(newRef);
  }
}
