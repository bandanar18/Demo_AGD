import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getDataSourceToken } from '@nestjs/typeorm';
import { RiskService } from './risk.service';
import { RiskAlertDb } from './entities/risk-alert.entity';

const mockRepo = () => ({
  findOne: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
});

const mockDs = () => ({
  query: jest.fn(),
});

const baseScaleTicket = {
  net_weight: 1000,
  declared_weight: 1000,
};

const baseSidunea = {
  payload: JSON.stringify({
    hs_code: '8471.30',
    package_count: 10,
    has_dua: true,
    has_bill_of_lading: true,
  }),
};

describe('RiskService', () => {
  let service: RiskService;
  let alertRepo: ReturnType<typeof mockRepo>;
  let ds: ReturnType<typeof mockDs>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RiskService,
        { provide: getRepositoryToken(RiskAlertDb), useFactory: mockRepo },
        { provide: getDataSourceToken(), useFactory: mockDs },
      ],
    }).compile();

    service = module.get<RiskService>(RiskService);
    alertRepo = module.get(getRepositoryToken(RiskAlertDb));
    ds = module.get(getDataSourceToken());
  });

  const setupMocks = (overrides: { scale?: any; sidunea?: any; inventory?: any } = {}) => {
    const scale = { ...baseScaleTicket, ...(overrides.scale ?? {}) };
    const sidunea = { ...baseSidunea, ...(overrides.sidunea ?? {}) };

    ds.query
      .mockResolvedValueOnce(scale ? [scale] : [])  // scale ticket
      .mockResolvedValueOnce(sidunea ? [sidunea] : [])  // sidunea reference
      .mockResolvedValueOnce([])  // inventory
      .mockResolvedValue(undefined); // upsert semaphore

    alertRepo.findOne.mockResolvedValue(null);
    alertRepo.create.mockImplementation((d: any) => d);
    alertRepo.save.mockResolvedValue({ id: 1 });
    alertRepo.find.mockResolvedValue([]);
  };

  describe('evaluateOperation', () => {
    it('returns no alerts when operation is clean', async () => {
      setupMocks();
      const result = await service.evaluateOperation('1');
      expect(result.alerts).toHaveLength(0);
    });

    it('detects weight mismatch > 5%', async () => {
      setupMocks({ scale: { net_weight: 1000, declared_weight: 900 } });
      const result = await service.evaluateOperation('1');
      const weightAlert = result.alerts.find((a: any) => a.alertType?.includes('weight') || a.alert_type?.includes('weight'));
      expect(weightAlert).toBeDefined();
    });

    it('flags suspicious HS code starting with 99', async () => {
      setupMocks({
        sidunea: {
          payload: JSON.stringify({
            hs_code: '9999.00',
            package_count: 10,
            has_dua: true,
            has_bill_of_lading: true,
          }),
        },
      });
      const result = await service.evaluateOperation('1');
      const hsAlert = result.alerts.find((a: any) =>
        (a.alertType ?? a.alert_type ?? '').includes('hs_code') ||
        (a.alertType ?? a.alert_type ?? '').includes('hs'),
      );
      expect(hsAlert).toBeDefined();
    });

    it('flags missing mandatory SIDUNEA docs', async () => {
      setupMocks({
        sidunea: {
          payload: JSON.stringify({
            hs_code: '8471.30',
            package_count: 5,
            has_dua: false,
            has_bill_of_lading: false,
          }),
        },
      });
      const result = await service.evaluateOperation('1');
      const docAlert = result.alerts.find((a: any) =>
        (a.alertType ?? a.alert_type ?? '').includes('doc') ||
        (a.alertType ?? a.alert_type ?? '').includes('missing'),
      );
      expect(docAlert).toBeDefined();
    });
  });

  describe('getActiveAlerts', () => {
    it('returns alerts list', async () => {
      const fakeAlerts = [{ id: 1, alertType: 'weight_mismatch', status: 'open' }];
      alertRepo.find.mockResolvedValue(fakeAlerts);
      const result = await service.getActiveAlerts();
      expect(result.length).toEqual(fakeAlerts.length);
    });
  });
});
