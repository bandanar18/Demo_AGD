import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Injectable()
export class ReportsService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async generateOperationsCsv(statusFilter?: string): Promise<string> {
    const params: any[] = [];
    let whereClause = '';
    if (statusFilter) {
      whereClause = 'WHERE status = $1';
      params.push(statusFilter);
    }

    const query = `
      SELECT
        id,
        'import'        AS operation_type,
        operation_number AS operation_number,
        status,
        port_of_loading,
        port_of_discharge AS port_dest,
        eta              AS scheduled_date,
        created_at
      FROM marketplace.marketplace_import_operation
      ${whereClause}
      UNION ALL
      SELECT
        id,
        'export'         AS operation_type,
        operation_number AS operation_number,
        status,
        port_of_loading,
        port_of_destination AS port_dest,
        etd              AS scheduled_date,
        created_at
      FROM marketplace.marketplace_export_operation
      ${whereClause}
      ORDER BY created_at DESC
    `;

    const rows = await this.dataSource.query(query, [...params, ...params]);

    const headers = ['ID', 'Type', 'OperationNumber', 'Status', 'PortOfLoading', 'PortDest', 'ScheduledDate', 'CreatedAt'];
    const csvRows = [headers.join(',')];

    for (const row of rows) {
      const line = [
        row.id,
        row.operation_type,
        row.operation_number ?? '',
        row.status ?? '',
        row.port_of_loading ?? '',
        row.port_dest ?? '',
        row.scheduled_date ? new Date(row.scheduled_date).toISOString() : '',
        new Date(row.created_at).toISOString(),
      ].map(val => `"${String(val).replace(/"/g, '""')}"`).join(',');
      csvRows.push(line);
    }

    return csvRows.join('\n');
  }

  async generateInvoicesCsv(): Promise<string> {
    try {
      const rows = await this.dataSource.query(`
        SELECT
          id,
          invoice_number,
          invoice_type,
          currency_code,
          amount_total,
          state,
          due_at,
          created_at
        FROM marketplace.marketplace_invoice_reference
        ORDER BY created_at DESC
      `);

      const headers = ['ID', 'InvoiceNumber', 'Type', 'Currency', 'Amount', 'State', 'DueAt', 'CreatedAt'];
      const csvRows = [headers.join(',')];
      for (const row of rows) {
        const line = [
          row.id,
          row.invoice_number ?? '',
          row.invoice_type ?? '',
          row.currency_code ?? '',
          row.amount_total ?? 0,
          row.state ?? '',
          row.due_at ? new Date(row.due_at).toISOString() : '',
          new Date(row.created_at).toISOString(),
        ].map(val => `"${String(val).replace(/"/g, '""')}"`).join(',');
        csvRows.push(line);
      }
      return csvRows.join('\n');
    } catch {
      return 'ID,InvoiceNumber,Type,Currency,Amount,State,DueAt,CreatedAt\n';
    }
  }
}
