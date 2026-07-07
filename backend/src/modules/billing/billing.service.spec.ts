import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { BillingService } from './billing.service';
import { InvoiceReference } from './entities/invoice-reference.entity';
import { CommissionRule } from './entities/commission-rule.entity';
import { CommissionLine } from './entities/commission-line.entity';
import { PaymentReference } from './entities/payment-reference.entity';
import { Settlement } from './entities/settlement.entity';
import { SettlementLine } from './entities/settlement-line.entity';

const mockRepo = () => ({
  findOne: jest.fn(),
  find: jest.fn(),
  findAndCount: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  createQueryBuilder: jest.fn(),
});

describe('BillingService', () => {
  let service: BillingService;
  let settlementRepo: ReturnType<typeof mockRepo>;
  let settlementLineRepo: ReturnType<typeof mockRepo>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BillingService,
        { provide: getRepositoryToken(InvoiceReference), useFactory: mockRepo },
        { provide: getRepositoryToken(CommissionRule), useFactory: mockRepo },
        { provide: getRepositoryToken(CommissionLine), useFactory: mockRepo },
        { provide: getRepositoryToken(PaymentReference), useFactory: mockRepo },
        { provide: getRepositoryToken(Settlement), useFactory: mockRepo },
        { provide: getRepositoryToken(SettlementLine), useFactory: mockRepo },
      ],
    }).compile();

    service = module.get<BillingService>(BillingService);
    settlementRepo = module.get(getRepositoryToken(Settlement));
    settlementLineRepo = module.get(getRepositoryToken(SettlementLine));
  });

  describe('getSettlements', () => {
    it('returns paginated list', async () => {
      settlementRepo.findAndCount.mockResolvedValue([[{ id: 1, settlementNumber: 'LIQ-2026-001' }], 1]);
      const result = await service.getSettlements({ limit: 10, offset: 0 });
      expect(result.total).toBe(1);
      expect(result.settlements).toHaveLength(1);
    });

    it('filters by providerId', async () => {
      settlementRepo.findAndCount.mockResolvedValue([[], 0]);
      await service.getSettlements({ providerId: 99 });
      const [, opts] = settlementRepo.findAndCount.mock.calls[0];
      expect(opts).toBeUndefined(); // where is first arg
      expect(settlementRepo.findAndCount.mock.calls[0][0].where).toMatchObject({ providerId: 99 });
    });
  });

  describe('getSettlementById', () => {
    it('throws NotFoundException when not found', async () => {
      settlementRepo.findOne.mockResolvedValue(null);
      await expect(service.getSettlementById(999)).rejects.toThrow(NotFoundException);
    });

    it('returns settlement with lines', async () => {
      const settlement = { id: 1, providerId: 6, status: 'draft' };
      const lines = [{ id: 1, settlementId: 1, description: 'Almacenaje', total: '100.00' }];
      settlementRepo.findOne.mockResolvedValue(settlement);
      settlementLineRepo.find.mockResolvedValue(lines);
      const result = await service.getSettlementById(1);
      expect(result.lines).toHaveLength(1);
      expect(result.lines![0].description).toBe('Almacenaje');
    });
  });

  describe('createSettlement', () => {
    it('creates settlement with computed totals', async () => {
      const created = { id: 5, settlementNumber: 'LIQ-2026-12345678', status: 'draft' };
      settlementRepo.create.mockReturnValue(created);
      settlementRepo.save.mockResolvedValue(created);
      settlementLineRepo.create.mockImplementation((d: any) => d);
      settlementLineRepo.save.mockResolvedValue([]);
      settlementRepo.findOne.mockResolvedValue(created);
      settlementLineRepo.find.mockResolvedValue([]);

      const result = await service.createSettlement({
        providerId: 6,
        periodStart: '2026-06-01',
        periodEnd: '2026-06-30',
        lines: [
          { description: 'Almacenaje', lineType: 'service', unitPrice: 500, quantity: 2 },
          { description: 'Comisión AGD', lineType: 'commission', unitPrice: 50 },
        ],
      });

      expect(settlementRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          totalRevenue: '1000',
          totalCommissions: '50',
          totalNet: '950',
          status: 'draft',
        }),
      );
      expect(result).toBeDefined();
    });
  });

  describe('updateSettlementStatus', () => {
    it('advances from draft to submitted', async () => {
      const settlement = { id: 1, status: 'draft' };
      settlementRepo.findOne.mockResolvedValue(settlement);
      settlementRepo.save.mockResolvedValue({ ...settlement, status: 'submitted' });
      const result = await service.updateSettlementStatus(1, 'submitted');
      expect(result.status).toBe('submitted');
    });

    it('rejects invalid transition', async () => {
      const settlement = { id: 1, status: 'paid' };
      settlementRepo.findOne.mockResolvedValue(settlement);
      await expect(service.updateSettlementStatus(1, 'draft')).rejects.toThrow(BadRequestException);
    });

    it('throws when settlement not found', async () => {
      settlementRepo.findOne.mockResolvedValue(null);
      await expect(service.updateSettlementStatus(999, 'submitted')).rejects.toThrow(NotFoundException);
    });

    it('sets approvedBy and approvedAt when approving', async () => {
      const settlement = { id: 1, status: 'submitted', approvedBy: null, approvedAt: null };
      settlementRepo.findOne.mockResolvedValue(settlement);
      settlementRepo.save.mockImplementation(async (s: any) => s);
      const result = await service.updateSettlementStatus(1, 'approved', 42);
      expect(result.approvedBy).toBe(42);
      expect(result.approvedAt).toBeInstanceOf(Date);
    });

    it('sets paidAt when marking as paid', async () => {
      const settlement = { id: 1, status: 'approved', paidAt: null };
      settlementRepo.findOne.mockResolvedValue(settlement);
      settlementRepo.save.mockImplementation(async (s: any) => s);
      const result = await service.updateSettlementStatus(1, 'paid');
      expect(result.paidAt).toBeInstanceOf(Date);
    });
  });
});
