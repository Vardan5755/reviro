import Item from "@config/db/models/Item";
import Partner from "@config/db/models/Partner";
import {
    IPartnerItem
} from "@modules/fulfillment-service/services/partner/io/IPartner";
import {
    BelongsTo,
    Column,
    DataType,
    Default,
    ForeignKey,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

interface PartnerCreationAttributes extends Omit<IPartnerItem, "partner_id" | "created_at" | "updated_at">
{
}

@Table({ tableName: "partner_items", timestamps: false })
export default class PartnerItems extends Model<IPartnerItem, PartnerCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare partner_item_id: string;

    @ForeignKey(() => Partner)
    @Column({ type: DataType.STRING, allowNull: false })
    declare partner_id: string;

    @ForeignKey(() => Item)
    @Column({ type: DataType.STRING, allowNull: false })
    declare item_id: string;

    @Column({ type: DataType.NUMBER, defaultValue: 0, allowNull: false })
    declare current_stock: number;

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

    @BelongsTo(() => Partner)
    declare partner: Partner;

    @BelongsTo(() => Item)
    declare item: Item;
}
