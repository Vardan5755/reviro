import Customer from "@config/db/models/Customer";
import Role from "@config/db/models/Role";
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

/**
 * Model representing a CustomerRole.
 */
@Table({ tableName: "customer_roles", timestamps: false })
export default class CustomerRole extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_role_id: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @ForeignKey(() => Role)
    @Column({ type: DataType.STRING, allowNull: false })
    declare role_id: string;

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
}
