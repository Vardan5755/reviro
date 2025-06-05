import CustomerOrder from "@config/db/models/CustomerOrder";
import Item from "@config/db/models/Item";
import { ICustomerOrderItem } from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";
import { Column, DataType, Default, ForeignKey, Model, PrimaryKey, Table } from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

interface OrderCreationAttributes extends Omit<ICustomerOrderItem, "customer_order_item_id" | "created_at" | "updated_at">
{
}

@Table({ tableName: "customer_order_items", timestamps: false })
export default class CustomerOrderItems extends Model<ICustomerOrderItem, OrderCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_order_item_id: string;

    @ForeignKey(() => CustomerOrder)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_order_id: string;

    @ForeignKey(() => Item)
    @Column({ type: DataType.STRING, allowNull: false })
    declare item_id: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
    declare order_quantity: number;

    @Column({ type: DataType.NUMBER })
    declare batch_size: number;

    @Column({ type: DataType.NUMBER })
    declare batch_quantity: number;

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
