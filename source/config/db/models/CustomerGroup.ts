import Customer from "@config/db/models/Customer";
import Group from "@config/db/models/Group";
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
 * Model representing a CustomerGroup.
 */
@Table({ tableName: "customer_groups", timestamps: false })
export default class CustomerGroup extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_group_id: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @ForeignKey(() => Group)
    @Column({ type: DataType.STRING, allowNull: false })
    declare group_id: string;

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
