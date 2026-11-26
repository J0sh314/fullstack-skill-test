import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { WfhRequestsService } from './wfh-requests.service';
import { CreateWfhRequestDto } from './dto/create-wfh-request.dto';
import { ReviewWfhRequestDto } from './dto/review-wfh-request.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { EmployeeRole } from '../entities/employee.entity';
import { WfhRequestStatus } from '../entities/wfh-request.entity';

const letterMulterConfig = {
  storage: diskStorage({
    destination: join(__dirname, '..', '..', 'uploads'),
    filename: (req, file, callback) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const ext = extname(file.originalname);
      callback(null, `wfh-letter-${uniqueSuffix}${ext}`);
    },
  }),
  fileFilter: (req, file, callback) => {
    if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|webp|pdf)$/)) {
      return callback(
        new BadRequestException('Only image or PDF files are allowed for WFH letter'),
        false,
      );
    }
    callback(null, true);
  },
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
};

@Controller('wfh-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WfhRequestsController {
  constructor(private readonly wfhRequestsService: WfhRequestsService) {}

  @Post()
  @Roles(EmployeeRole.EMPLOYEE)
  @UseInterceptors(FileInterceptor('letter', letterMulterConfig))
  async create(
    @CurrentUser('id') userId: number,
    @Body() dto: CreateWfhRequestDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.wfhRequestsService.create(userId, dto, file?.filename);
  }

  @Get('my')
  @Roles(EmployeeRole.EMPLOYEE)
  async findMy(@CurrentUser('id') userId: number) {
    return this.wfhRequestsService.findMy(userId);
  }

  @Get()
  @Roles(EmployeeRole.ADMIN)
  async findAll(@Query('status') status?: WfhRequestStatus) {
    return this.wfhRequestsService.findAll(status);
  }

  @Put(':id/review')
  @Roles(EmployeeRole.ADMIN)
  async review(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewWfhRequestDto,
  ) {
    return this.wfhRequestsService.review(id, dto);
  }
}
