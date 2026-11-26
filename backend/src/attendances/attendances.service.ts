import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Attendance } from '../entities/attendance.entity';
import { EmployeeRole } from '../entities/employee.entity';
import { CreateAttendanceDto } from './dto/create-attendance.dto';

@Injectable()
export class AttendancesService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
  ) {}

  async submitAttendance(
    employee_id: number,
    createAttendanceDto: CreateAttendanceDto,
    photoFilename: string,
  ) {
    // Use server-local date & time consistently (avoid UTC/local mismatch)
    const today = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

    // Check if already submitted today
    const existing = await this.attendanceRepository.findOne({
      where: {
        employee_id,
        attendance_date: dateStr,
      },
    });

    if (existing) {
      throw new BadRequestException('You have already submitted attendance for today');
    }

    const timeStr = `${pad(today.getHours())}:${pad(today.getMinutes())}:${pad(today.getSeconds())}`;

    const attendance = this.attendanceRepository.create({
      employee_id,
      attendance_date: dateStr,
      clock_in_time: timeStr,
      photo_url: `/uploads/${photoFilename}`,
      notes: createAttendanceDto.notes,
      latitude: createAttendanceDto.latitude,
      longitude: createAttendanceDto.longitude,
    });

    return this.attendanceRepository.save(attendance);
  }

  async updateAttendance(
    id: number,
    userId: number,
    userRole: EmployeeRole,
    updateAttendanceDto: CreateAttendanceDto,
    photoFilename?: string,
  ) {
    const attendance = await this.attendanceRepository.findOne({
      where: { id },
    });

    if (!attendance) {
      throw new NotFoundException(`Attendance with ID ${id} not found`);
    }

    if (userRole !== EmployeeRole.ADMIN && attendance.employee_id !== userId) {
      throw new ForbiddenException('You can only edit your own attendance records');
    }

    if (photoFilename) {
      attendance.photo_url = `/uploads/${photoFilename}`;
    }
    if (updateAttendanceDto.notes !== undefined) {
      attendance.notes = updateAttendanceDto.notes;
    }
    if (updateAttendanceDto.latitude !== undefined) {
      attendance.latitude = updateAttendanceDto.latitude;
    }
    if (updateAttendanceDto.longitude !== undefined) {
      attendance.longitude = updateAttendanceDto.longitude;
    }

    return this.attendanceRepository.save(attendance);
  }

  async remove(id: number) {
    const attendance = await this.attendanceRepository.findOne({
      where: { id },
    });

    if (!attendance) {
      throw new NotFoundException(`Attendance with ID ${id} not found`);
    }

    await this.attendanceRepository.remove(attendance);
    return { message: 'Attendance record deleted successfully' };
  }

  async removeByEmployee(employee_id: number) {
    const result = await this.attendanceRepository.delete({ employee_id });
    return {
      message: `Deleted ${result.affected || 0} attendance log(s) for employee`,
      deletedCount: result.affected || 0,
    };
  }

  async getMyAttendances(employee_id: number, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [data, total] = await this.attendanceRepository.findAndCount({
      where: { employee_id },
      order: { attendance_date: 'DESC' },
      skip,
      take: limit,
    });

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    employee_id?: number,
    startDate?: string,
    endDate?: string,
  ) {
    const skip = (page - 1) * limit;

    const queryBuilder = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.employee', 'employee')
      .select([
        'attendance.id',
        'attendance.employee_id',
        'attendance.attendance_date',
        'attendance.clock_in_time',
        'attendance.photo_url',
        'attendance.notes',
        'attendance.latitude',
        'attendance.longitude',
        'attendance.created_at',
        'employee.id',
        'employee.name',
        'employee.email',
        'employee.department',
      ]);

    if (employee_id) {
      queryBuilder.andWhere('attendance.employee_id = :employee_id', { employee_id });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere(
        'attendance.attendance_date BETWEEN :startDate AND :endDate',
        { startDate, endDate },
      );
    } else if (startDate) {
      queryBuilder.andWhere('attendance.attendance_date >= :startDate', { startDate });
    } else if (endDate) {
      queryBuilder.andWhere('attendance.attendance_date <= :endDate', { endDate });
    }

    const [data, total] = await queryBuilder
      .orderBy('attendance.attendance_date', 'DESC')
      .addOrderBy('attendance.clock_in_time', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const attendance = await this.attendanceRepository.findOne({
      where: { id },
      relations: ['employee'],
    });

    if (!attendance) {
      throw new NotFoundException(`Attendance with ID ${id} not found`);
    }

    // Remove password from employee relation
    if (attendance.employee) {
      const { password, ...employeeData } = attendance.employee as any;
      attendance.employee = employeeData;
    }

    return attendance;
  }
}
