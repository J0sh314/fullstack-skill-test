import { IsNotEmpty, IsString } from 'class-validator';

export class CreateWfhRequestDto {
  @IsString()
  @IsNotEmpty()
  request_date: string;

  @IsString()
  @IsNotEmpty()
  reason: string;
}
