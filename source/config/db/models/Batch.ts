import CustomerOrder from "@config/db/models/CustomerOrder";
import {
    IPartner
} from "@modules/fulfillment-service/services/partner/io/IPartner";
import {
    BelongsTo,
    Column,
    DataType,
    Default,
    ForeignKey,
    Index,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import OrderItems from "./OrderItems";

export interface IBatch
{
    batch_id?: string;
    customer_order_id?: string;
    order_item_id: string;
    batch_number: number;
    redirect_url?: string;
    qr_code_url: string;
    qr_code_path: string;
    created_at?: number;
    updated_at?: number;
}

interface BatchCreationAttributes extends Omit<IPartner, "batch_id" | "created_at" | "updated_at">
{
}

@Table({ tableName: "batches", timestamps: false })
export default class Batch extends Model<IBatch, BatchCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare batch_id: string;

    @Index
    @ForeignKey(() => OrderItems)
    @Column({ type: DataType.STRING, allowNull: false })
    declare order_item_id: string;

    @ForeignKey(() => CustomerOrder)
    @Column({ type: DataType.STRING, allowNull: true })
    declare customer_order_id: string;

    @Column({ type: DataType.INTEGER, allowNull: false })
    declare batch_number: number;

    @Index
    @Column({ type: DataType.STRING, unique: true, allowNull: false })
    declare qr_code_url: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare qr_code_path: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare redirect_url: string;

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

    @BelongsTo(() => OrderItems)
    declare order_item: OrderItems;

    @BelongsTo(() => CustomerOrder)
    declare customer_orders: CustomerOrder[];
}
