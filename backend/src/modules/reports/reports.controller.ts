import { Controller, Get, Res, UseGuards, Query } from '@nestjs/common';
import { Response } from 'express';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('operations/csv')
  async exportOperationsCsv(@Res() res: Response, @Query('status') status?: string) {
    const csv = await this.reportsService.generateOperationsCsv(status);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="operations_report.csv"');
    return res.status(200).send(csv);
  }

  @Get('invoices/csv')
  async exportInvoicesCsv(@Res() res: Response) {
    const csv = await this.reportsService.generateInvoicesCsv();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="invoices_report.csv"');
    return res.status(200).send(csv);
  }
}
