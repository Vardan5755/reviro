import Item from "@config/db/models/Item";
import OrderItems from "@config/db/models/OrderItems";
import Partner from "@config/db/models/Partner";
import { IOrder } from "@modules/fulfillment-service/services/order/io/IOrder";
import {
    BelongsTo,
    BelongsToMany,
    Column,
    DataType,
    Default,
    ForeignKey,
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
@Table({ tableName: "orders", timestamps: false })
export default class Order extends Model<IOrder, OrderCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare order_id: string;

    @ForeignKey(() => Partner)
    @Column({ type: DataType.STRING, allowNull: true })
    declare partner_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare status: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare files_path: string;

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
        through: () => OrderItems,
        constraints: false
    })
    declare items: Item[];

    @BelongsTo(() => Partner)
    declare partner: Partner;
}
