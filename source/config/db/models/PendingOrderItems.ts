import Item from "@config/db/models/Item";
import PendingOrder from "@config/db/models/PendingOrder";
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

@Table({ tableName: "pending_order_items", timestamps: false })
export default class PendingOrderItems extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare pending_order_item_id: string;

    @ForeignKey(() => PendingOrder)
    @Column({ type: DataType.STRING, allowNull: false })
    declare pending_order_id: string;

    @ForeignKey(() => Item)
    @Column({ type: DataType.STRING, allowNull: false })
    declare item_id: string;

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
