import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WfhRequest } from '../entities/wfh-request.entity';
import { WfhRequestsController } from './wfh-requests.controller';
import { WfhRequestsService } from './wfh-requests.service';

@Module({
  imports: [TypeOrmModule.forFeature([WfhRequest])],
  controllers: [WfhRequestsController],
  providers: [WfhRequestsService],
})
export class WfhRequestsModule {}
