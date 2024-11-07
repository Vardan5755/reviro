import Company from "@config/db/models/Company";
import {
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
        billing_id!: string;

    @ForeignKey(() => Company)
    @Column({ type: DataType.STRING, allowNull: false })
        company_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        customer_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        location_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        address!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        street!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        city!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        country!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        country_code!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        postcode!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        vat_number!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        payment_method!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        tax_id!: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
        created_at!: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
        updated_at!: number;
}
