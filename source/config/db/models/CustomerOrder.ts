import Batch from "@config/db/models/Batch";
import Company from "@config/db/models/Company";
import CustomerOrderItems from "@config/db/models/CustomerOrderItems";
import Item from "@config/db/models/Item";
import Location from "@config/db/models/Location";
import Partner from "@config/db/models/Partner";
import { ICustomerOrder } from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";
import {
    BelongsTo,
    BelongsToMany,
    Column,
    DataType,
    Default,
    ForeignKey,
    HasMany,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import Customer from "./Customer";
import { v4 as uuidv4 } from "uuid";

interface CustomerOrderCreationAttributes extends Omit<ICustomerOrder, "customer_order_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a CustomerOrders.
 */
@Table({ tableName: "customer_orders", timestamps: false })
export default class CustomerOrder extends Model<ICustomerOrder, CustomerOrderCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_order_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_order_short_id: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @ForeignKey(() => Company)
    @Column({ type: DataType.STRING, allowNull: false })
    declare company_id: string;

    @ForeignKey(() => Location)
    @Column({ type: DataType.STRING, allowNull: false })
    declare location_id: string;

    @ForeignKey(() => Partner)
    @Column({ type: DataType.STRING, allowNull: false })
    declare partner_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare priority: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare status: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare image: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare tracking_id: string;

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

    @HasMany(() => Batch)
    declare batches: Batch[];

    @BelongsTo(() => Customer)
    declare customer: Customer;

    @BelongsTo(() => Company)
    declare company: Company;

    @BelongsTo(() => Location)
    declare location: Location;

    @BelongsTo(() => Partner)
    declare partner: Partner;

    @BelongsToMany(() => Item, {
        through: () => CustomerOrderItems,
        constraints: false
    })
    declare items: Item[];
}
