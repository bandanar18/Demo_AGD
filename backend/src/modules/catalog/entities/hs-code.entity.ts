import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ schema: 'marketplace', name: 'marketplace_hs_code' })
export class HsCode {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'varchar', length: 32, unique: true })
  code: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'section_name', type: 'varchar', length: 128, nullable: true })
  sectionName: string | null;

  @Column({ name: 'chapter_name', type: 'varchar', length: 128, nullable: true })
  chapterName: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;
}
