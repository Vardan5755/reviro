import { Column, DataType, Default, Model, PrimaryKey, Table } from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

/**
 * Model representing a Customer.
 * Each customer has a unique ID, first name, last name, email, password, role, status, and timestamps.
 */
@Table({ tableName: "customers", timestamps: true })
export default class Customer extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        customer_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        google_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        first_name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        last_name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        email!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        password!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        status!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        profile_picture!: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
        created_at!: number;

    @Column({ type: DataType.NUMBER, allowNull: false })
        updated_at!: number;
}
