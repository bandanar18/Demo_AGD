import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_document_checklist' })
export class DocumentChecklist {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  // Columnas originales migración 017
  @Column({ name: 'import_operation_id', type: 'bigint', nullable: true })
  importOperationId: number | null;

  @Column({ name: 'export_operation_id', type: 'bigint', nullable: true })
  exportOperationId: number | null;

  // document_type es el nombre original en la DB; document_type_code es el alias añadido en 026
  @Column({ name: 'document_type_code', type: 'varchar', length: 64, nullable: true })
  documentTypeCode: string | null;

  @Column({ name: 'mandatory', type: 'boolean', default: false })
  mandatory: boolean;

  @Column({ name: 'customs_document_id', type: 'bigint', nullable: true })
  customsDocumentId: number | null;

  // Columnas de validación añadidas en migración 026
  @Column({ name: 'validation_state', type: 'varchar', length: 24, default: 'pending' })
  validationState: string;

  @Column({ name: 'validated_by', type: 'bigint', nullable: true })
  validatedBy: number | null;

  @Column({ name: 'validated_at', type: 'timestamptz', nullable: true })
  validatedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  remarks: string | null;
}
