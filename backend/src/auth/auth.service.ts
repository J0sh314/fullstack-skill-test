import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Employee } from '../entities/employee.entity';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    const employee = await this.employeeRepository.findOne({
      where: { email, is_active: true },
    });

    if (!employee) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, employee.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload = {
      sub: employee.id,
      email: employee.email,
      role: employee.role,
    };

    const token = this.jwtService.sign(payload);

    return {
      access_token: token,
      user: {
        id: employee.id,
        name: employee.name,
        email: employee.email,
        phone: employee.phone,
        role: employee.role,
        department: employee.department,
        position: employee.position,
      },
    };
  }

  async getProfile(userId: number) {
    const employee = await this.employeeRepository.findOne({
      where: { id: userId, is_active: true },
    });

    if (!employee) {
      throw new UnauthorizedException('User not found');
    }

    const { password, ...result } = employee;
    return result;
  }

  async updateProfile(userId: number, updateProfileDto: UpdateProfileDto) {
    const employee = await this.employeeRepository.findOne({
      where: { id: userId, is_active: true },
    });

    if (!employee) {
      throw new UnauthorizedException('User not found');
    }

    if (updateProfileDto.name !== undefined) {
      employee.name = updateProfileDto.name.trim();
    }
    if (updateProfileDto.phone !== undefined) {
      employee.phone = updateProfileDto.phone.trim() || null;
    }
    if (updateProfileDto.department !== undefined) {
      employee.department = updateProfileDto.department.trim() || null;
    }
    if (updateProfileDto.position !== undefined) {
      employee.position = updateProfileDto.position.trim() || null;
    }

    if (updateProfileDto.newPassword) {
      if (updateProfileDto.currentPassword) {
        const isCurrentValid = await bcrypt.compare(
          updateProfileDto.currentPassword,
          employee.password,
        );
        if (!isCurrentValid) {
          throw new BadRequestException('Current password is incorrect');
        }
      }
      employee.password = await bcrypt.hash(updateProfileDto.newPassword, 10);
    }

    const saved = await this.employeeRepository.save(employee);
    const { password, ...result } = saved;
    return result;
  }
}
