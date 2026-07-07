import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SiduneaService } from './sidunea.service';
import { SiduneaController } from './sidunea.controller';
import { SiduneaReference } from './entities/sidunea-reference.entity';

@Module({
  imports: [TypeOrmModule.forFeature([SiduneaReference])],
  controllers: [SiduneaController],
  providers: [SiduneaService],
  exports: [SiduneaService],
})
export class SiduneaModule {}
