import Item from "@config/db/models/Item";
import Order from "@config/db/models/Order";
import { IOrderItem } from "@modules/fulfillment-service/services/order/io/IOrder";
import { Column, DataType, Default, ForeignKey, Model, PrimaryKey, Table } from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

interface OrderCreationAttributes extends Omit<IOrderItem, "order_id" | "created_at" | "updated_at">
{
}

@Table({ tableName: "order_items", timestamps: false })
export default class OrderItems extends Model<IOrderItem, OrderCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare order_item_id: string;

    @ForeignKey(() => Order)
    @Column({ type: DataType.STRING, allowNull: false })
    declare order_id: string;

    @ForeignKey(() => Item)
    @Column({ type: DataType.STRING, allowNull: false })
    declare item_id: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
    declare order_quantity: number;

    @Column({ type: DataType.NUMBER, allowNull: false })
    declare received_quantity: number;

    @Column({ type: DataType.NUMBER, allowNull: true })
    declare batch_size: number;

    @Column({ type: DataType.NUMBER, allowNull: true })
    declare min_order_quantity: number;

    @Column({ type: DataType.NUMBER, allowNull: true })
    declare threshold_quantity: number;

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
