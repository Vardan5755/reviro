import Company from "@config/db/models/Company";
import {
    BelongsTo,
    Column,
    DataType,
    Default,
    ForeignKey,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

@Table({ tableName: "billings", timestamps: false })
export default class Billing extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare billing_id: string;

    @ForeignKey(() => Company)
    @Column({ type: DataType.STRING, allowNull: false })
    declare company_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare location_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare address: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare street: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare city: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare country_code: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare postcode: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare vat_number: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare payment_method: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare tax_id: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    declare created_at: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    declare updated_at: number;

    @BelongsTo(() => Company)
    company: Company;
}
