import CustomerOrder from "@config/db/models/CustomerOrder";
import CustomerOrderItems from "@config/db/models/CustomerOrderItems";
import Order from "@config/db/models/Order";
import OrderItems from "@config/db/models/OrderItems";
import Partner from "@config/db/models/Partner";
import PartnerItems from "@config/db/models/PartnerItems";
import { IItem } from "@modules/fulfillment-service/services/item/io/IItem";
import {
    BeforeDestroy,
    BelongsToMany,
    Column,
    DataType,
    Default,
    HasMany,
    Index,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

interface ItemCreationAttributes extends Omit<IItem, "item_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing an Items.
 */
@Table({
    tableName: "items",
    timestamps: true,
    paranoid: true,
    createdAt: "created_at",
    updatedAt: "updated_at",
    deletedAt: "deleted_at"
})
export default class Item extends Model<IItem, ItemCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare item_id: string;

    @Column({ type: DataType.STRING, unique: true, allowNull: false })
    declare name: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
    declare price_per_batch: number;

    @Column({ type: DataType.STRING, allowNull: false })
    declare currency: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare language: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
    declare batch_size: number;

    @Column({ type: DataType.NUMBER })
    declare batch_quantity: number;

    @Column({ type: DataType.STRING, allowNull: false })
    declare status: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare template: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare preview: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare description: string;

    @Index
    @Column({ type: DataType.STRING, unique: true, allowNull: false })
    declare heroboard_url: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
    declare min_order_quantity: number;

    @Column({ type: DataType.NUMBER, allowNull: false })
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

    @Column({
        type: DataType.BIGINT
    })
    declare deleted_at: number;

    @BelongsToMany(() => Partner, {
        through: () => PartnerItems,
        constraints: false
    })
    declare partners: Partner[];

    @BelongsToMany(() => CustomerOrder, {
        through: () => CustomerOrderItems,
        constraints: false
    })
    declare customer_orders: CustomerOrder[];

    @BelongsToMany(() => Order, {
        through: () => OrderItems,
        constraints: false
    })
    declare orders: Order[];

    @HasMany(() => PartnerItems)
    declare partner_items: PartnerItems[];

    @BeforeDestroy
    static softDeleteAsNumber(instance: Item): void
    {
        instance.setDataValue("deleted_at", Date.now());
    }
}

