import { BelongsTo, Column, DataType, Default, ForeignKey, Model, PrimaryKey, Table } from "sequelize-typescript";
import { Company } from "./Company";
import { v4 as uuidv4 } from "uuid";
import Customer from "./Customer";

@Table({ tableName: "billing_info", timestamps: false })
export class BillingInfo extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        billing_info_id!: string;

    @ForeignKey(() => Company)
    @Column({ type: DataType.STRING, allowNull: false })
        company_id!: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: false })
        customer_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        billing_address!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        billing_street!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        billing_city !: string;

    @Column({ type: DataType.STRING, allowNull: false })
        billing_country!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        billing_postal_code!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        vat_number!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        payment_method!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        tax_id!: string;

    @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: () => Date.now() })
        created_at!: number;

    @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: () => Date.now() })
        updated_at!: number;

    @BelongsTo(() => Company)
        company!: Company;

    @BelongsTo(() => Customer)
        customer!: Customer;
}
