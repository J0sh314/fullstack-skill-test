import { IsOptional, IsString, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

// Multipart form fields arrive as strings; @Type converts them to numbers.
export class CreateAttendanceDto {
  @IsString()
  @IsOptional()
  notes?: string;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  latitude?: number;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  longitude?: number;
}
