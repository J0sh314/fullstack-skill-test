import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { AttendancesService } from './attendances.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { EmployeeRole } from '../entities/employee.entity';

const multerConfig = {
  storage: diskStorage({
    destination: join(__dirname, '..', '..', 'uploads'),
    filename: (req, file, callback) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const ext = extname(file.originalname);
      callback(null, `attendance-${uniqueSuffix}${ext}`);
    },
  }),
  fileFilter: (req, file, callback) => {
    if (!file.mimetype.match(/\/(jpg|jpeg|png|gif|webp)$/)) {
      return callback(new BadRequestException('Only image files are allowed'), false);
    }
    callback(null, true);
  },
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
};

@Controller('attendances')
@UseGuards(JwtAuthGuard)
export class AttendancesController {
  constructor(private readonly attendancesService: AttendancesService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(EmployeeRole.EMPLOYEE)
  @UseInterceptors(FileInterceptor('photo', multerConfig))
  async submitAttendance(
    @CurrentUser('id') userId: number,
    @Body() createAttendanceDto: CreateAttendanceDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Photo is required');
    }
    return this.attendancesService.submitAttendance(
      userId,
      createAttendanceDto,
      file.filename,
    );
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles(EmployeeRole.EMPLOYEE, EmployeeRole.ADMIN)
  @UseInterceptors(FileInterceptor('photo', multerConfig))
  async updateAttendance(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { id: number; role: EmployeeRole },
    @Body() updateAttendanceDto: CreateAttendanceDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.attendancesService.updateAttendance(
      id,
      user.id,
      user.role,
      updateAttendanceDto,
      file?.filename,
    );
  }

  @Get('my')
  @UseGuards(RolesGuard)
  @Roles(EmployeeRole.EMPLOYEE)
  async getMyAttendances(
    @CurrentUser('id') userId: number,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.attendancesService.getMyAttendances(userId, page || 1, limit || 10);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(EmployeeRole.ADMIN)
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('employee_id') employee_id?: number,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string,
  ) {
    return this.attendancesService.findAll(
      page || 1,
      limit || 10,
      employee_id,
      startDate,
      endDate,
    );
  }

  @Delete('employee/:employeeId')
  @UseGuards(RolesGuard)
  @Roles(EmployeeRole.ADMIN)
  async removeByEmployee(@Param('employeeId', ParseIntPipe) employeeId: number) {
    return this.attendancesService.removeByEmployee(employeeId);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(EmployeeRole.ADMIN)
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.attendancesService.remove(id);
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(EmployeeRole.ADMIN)
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.attendancesService.findOne(id);
  }
}
