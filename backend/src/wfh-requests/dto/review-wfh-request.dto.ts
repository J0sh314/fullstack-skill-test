import { IsEnum, IsOptional, IsString } from 'class-validator';
import { WfhRequestStatus } from '../../entities/wfh-request.entity';

export class ReviewWfhRequestDto {
  @IsEnum(WfhRequestStatus)
  status: WfhRequestStatus;

  @IsString()
  @IsOptional()
  admin_notes?: string;
}
