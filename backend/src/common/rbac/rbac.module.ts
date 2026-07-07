import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { IrModelAccess } from './entities/ir-model-access.entity';
import { IrRule } from './entities/ir-rule.entity';
import { ResGroup } from '../../modules/groups/entities/res-group.entity';

import { RbacService } from './rbac.service';
import { AbacPolicy } from './abac.policy';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([IrModelAccess, IrRule, ResGroup])],
  providers: [RbacService, AbacPolicy],
  exports: [RbacService, AbacPolicy],
})
export class RbacModule {}
