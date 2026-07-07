import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn,
} from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_customs_document' })
export class CustomsDocument {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'uuid', default: () => 'gen_random_uuid()' })
  uuid: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ name: 'created_by', type: 'bigint', nullable: true })
  createdBy: number | null;

  @Column({ name: 'updated_by', type: 'bigint', nullable: true })
  updatedBy: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz' })
  deletedAt: Date | null;

  @Column({ name: 'import_operation_id', type: 'bigint', nullable: true })
  importOperationId: number | null;

  @Column({ name: 'export_operation_id', type: 'bigint', nullable: true })
  exportOperationId: number | null;

  // document_type → alias TS "documentTypeCode" (columna real en DB)
  @Column({ name: 'document_type', type: 'varchar', length: 64 })
  documentTypeCode: string;

  // reference_number → alias TS "documentNumber" (columna real en DB)
  @Column({ name: 'reference_number', type: 'varchar', length: 128, nullable: true })
  documentNumber: string | null;

  // attachment_id es nullable (el archivo se sube después)
  @Column({ name: 'attachment_id', type: 'bigint', nullable: true })
  attachmentId: number | null;

  @Column({ type: 'varchar', length: 32, default: 'missing' })
  status: string;

  // Constraint de DB: is_official = FALSE siempre
  @Column({ name: 'is_official', type: 'boolean', default: false })
  isOfficial: boolean;

  // Columnas enriquecidas añadidas en migración 026
  @Column({ name: 'document_date', type: 'date', nullable: true })
  documentDate: string | null;

  @Column({ name: 'issued_by', type: 'varchar', length: 255, nullable: true })
  issuedBy: string | null;

  @Column({ name: 'version_no', type: 'int', default: 1 })
  versionNo: number;

  @Column({ name: 'doc_metadata', type: 'jsonb', default: '{}' })
  metadata: Record<string, any>;
}
