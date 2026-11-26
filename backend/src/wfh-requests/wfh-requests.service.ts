import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WfhRequest, WfhRequestStatus } from '../entities/wfh-request.entity';
import { CreateWfhRequestDto } from './dto/create-wfh-request.dto';
import { ReviewWfhRequestDto } from './dto/review-wfh-request.dto';

@Injectable()
export class WfhRequestsService {
  constructor(
    @InjectRepository(WfhRequest)
    private readonly wfhRequestRepository: Repository<WfhRequest>,
  ) {}

  async create(
    employee_id: number,
    dto: CreateWfhRequestDto,
    letterFilename?: string,
  ) {
    const req = this.wfhRequestRepository.create({
      employee_id,
      request_date: dto.request_date,
      reason: dto.reason,
      letter_url: letterFilename ? `/uploads/${letterFilename}` : null,
      status: WfhRequestStatus.PENDING,
    });
    return this.wfhRequestRepository.save(req);
  }

  async findMy(employee_id: number) {
    return this.wfhRequestRepository.find({
      where: { employee_id },
      order: { created_at: 'DESC' },
    });
  }

  async findAll(status?: WfhRequestStatus) {
    const qb = this.wfhRequestRepository
      .createQueryBuilder('req')
      .leftJoinAndSelect('req.employee', 'employee')
      .select([
        'req.id',
        'req.employee_id',
        'req.request_date',
        'req.reason',
        'req.letter_url',
        'req.status',
        'req.admin_notes',
        'req.created_at',
        'req.updated_at',
        'employee.id',
        'employee.name',
        'employee.email',
        'employee.department',
        'employee.position',
      ])
      .orderBy('req.created_at', 'DESC');

    if (status) {
      qb.where('req.status = :status', { status });
    }

    return qb.getMany();
  }

  async review(id: number, dto: ReviewWfhRequestDto) {
    const req = await this.wfhRequestRepository.findOne({
      where: { id },
      relations: ['employee'],
    });
    if (!req) {
      throw new NotFoundException(`WFH Request with ID ${id} not found`);
    }
    req.status = dto.status;
    req.admin_notes = dto.admin_notes ?? null;
    const saved = await this.wfhRequestRepository.save(req);
    if (saved.employee) {
      const { password, ...emp } = saved.employee as any;
      saved.employee = emp;
    }
    return saved;
  }
}
