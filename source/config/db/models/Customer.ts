import { Column, DataType, Default, HasMany, Index, Model, PrimaryKey, Table } from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import { Company } from "./Company";

/**
 * Model representing a Customer.
 * Each customer has a unique ID, first name, last name, email, password, role, status, and timestamps.
 */
@Table({ tableName: "customers", timestamps: false })
export default class Customer extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        customer_id!: string;

    @Index("customer_google_id_index")
    @Column({ type: DataType.STRING, allowNull: true })
        google_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        first_name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        last_name!: string;

    @Index("customer_email_index")
    @Column({ type: DataType.STRING, allowNull: false })
        email!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        password!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        status!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        profile_picture!: string;

    @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: () => Date.now() })
        created_at!: number;

    @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: () => Date.now() })
        updated_at!: number;

    @HasMany(() => Company)
        companies!: Company[];
}
