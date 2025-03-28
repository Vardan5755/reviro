import Item from "@config/db/models/Item";
import PendingOrderItems from "@config/db/models/PendingOrderItems";
import { IOrder } from "@modules/fulfillment-service/services/order/io/IOrder";
import {
    BelongsToMany,
    Column,
    DataType,
    Default,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

interface OrderCreationAttributes extends Omit<IOrder, "order_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing an Order.
 */
@Table({ tableName: "", timestamps: false })
export default class PendingOrder extends Model<IOrder, OrderCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare pending_order_id: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
    declare order_quantity: number;

    @Column({ type: DataType.NUMBER, allowNull: false })
    declare received_quantity: number;

    @Column({ type: DataType.STRING, allowNull: false })
    declare status: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
    declare created_at: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
    declare updated_at: number;

    @BelongsToMany(() => Item, {
        through: () => PendingOrderItems,
        constraints: false
    })
    declare items: Item[];
}
