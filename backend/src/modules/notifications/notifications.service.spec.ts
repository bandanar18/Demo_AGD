import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { NotificationsService } from './notifications.service';

const mockDs = () => ({
  query: jest.fn(),
});

describe('NotificationsService', () => {
  let service: NotificationsService;
  let ds: ReturnType<typeof mockDs>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getDataSourceToken(), useFactory: mockDs },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
    ds = module.get(getDataSourceToken());
  });

  describe('getNotifications', () => {
    it('returns empty array when all queries fail (graceful degradation)', async () => {
      ds.query.mockRejectedValue(new Error('table does not exist'));
      const result = await service.getNotifications(1);
      expect(result).toEqual([]);
    });

    it('aggregates risk alerts with type warning/error', async () => {
      ds.query
        .mockResolvedValueOnce([
          { id: 1, alert_type: 'weight_mismatch', severity: 'high', description: 'Diferencia > 5%', created_at: new Date().toISOString() },
          { id: 2, alert_type: 'missing_docs', severity: 'medium', description: 'DUA faltante', created_at: new Date().toISOString() },
        ])
        .mockRejectedValueOnce(new Error('no table'))  // quotations fails
        .mockRejectedValueOnce(new Error('no table')); // docs fails

      const result = await service.getNotifications(1);
      expect(result).toHaveLength(2);
      expect(result[0].type).toBe('error'); // high severity → error
      expect(result[1].type).toBe('warning'); // medium severity → warning
      expect(result[0].id).toBe('risk-1');
      expect(result[0].link).toBe('/dashboard/risk/alerts');
    });

    it('aggregates quotation notifications', async () => {
      ds.query
        .mockRejectedValueOnce(new Error('no table'))  // risk fails
        .mockResolvedValueOnce([
          { id: 10, status: 'pending', service_name: 'Almacenaje', created_at: new Date().toISOString() },
        ])
        .mockRejectedValueOnce(new Error('no table')); // docs fails

      const result = await service.getNotifications(1);
      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('info');
      expect(result[0].id).toBe('quote-10');
      expect(result[0].link).toBe('/dashboard/quotations/provider');
    });

    it('sorts results by createdAt descending', async () => {
      const older = new Date(Date.now() - 3600_000).toISOString();
      const newer = new Date().toISOString();

      ds.query
        .mockResolvedValueOnce([
          { id: 1, alert_type: 'x', severity: 'low', description: 'old', created_at: older },
        ])
        .mockResolvedValueOnce([
          { id: 20, status: 'pending', service_name: 'Svc', created_at: newer },
        ])
        .mockRejectedValueOnce(new Error('no table'));

      const result = await service.getNotifications(1);
      expect(result[0].createdAt).toBe(newer);  // newer first
      expect(result[1].createdAt).toBe(older);
    });

    it('caps results at 20', async () => {
      const manyAlerts = Array.from({ length: 25 }, (_, i) => ({
        id: i + 1,
        alert_type: 'x',
        severity: 'low',
        description: `Alert ${i}`,
        created_at: new Date().toISOString(),
      }));

      ds.query
        .mockResolvedValueOnce(manyAlerts)
        .mockRejectedValueOnce(new Error('no table'))
        .mockRejectedValueOnce(new Error('no table'));

      const result = await service.getNotifications(1);
      expect(result.length).toBeLessThanOrEqual(20);
    });
  });
});
