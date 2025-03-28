import { IBilling } from "@modules/payment-service/services/io/IBilling";
import { BelongsTo, Column, DataType, Default, ForeignKey, Model, PrimaryKey, Table } from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import Customer from "./Customer";
import Company from "@config/db/models/Company";
import Location from "@config/db/models/Location";
import { ICustomerOrder } from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";

interface CustomerOrderCreationAttributes extends Omit<IBilling, "customer_order_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a CustomerOrders.
 */
@Table({ tableName: "customerOrders", timestamps: false })
export default class CustomerOrder extends Model<ICustomerOrder, CustomerOrderCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_order_id: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @ForeignKey(() => Company)
    @Column({ type: DataType.STRING, allowNull: false })
    declare company_id: string;

    @ForeignKey(() => Location)
    @Column({ type: DataType.STRING, allowNull: false })
    declare location_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare amount: number;

    @Column({ type: DataType.STRING, allowNull: false })
    declare priority: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare status: string;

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

    @BelongsTo(() => Customer)
    declare customer: Customer;

    @BelongsTo(() => Company)
    declare company: Company;

    @BelongsTo(() => Location)
    declare location: Location;
}
