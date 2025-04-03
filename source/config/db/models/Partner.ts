import Item from "@config/db/models/Item";
import Order from "@config/db/models/Order";
import PartnerItems from "@config/db/models/PartnerItems";
import Region from "@config/db/models/Region";
import User from "@config/db/models/User";
import { IPartner } from "@modules/fulfillment-service/services/partner/io/IPartner";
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
import { v4 as uuidv4 } from "uuid";
import CustomerOrder from "@config/db/models/CustomerOrder";

interface PartnerCreationAttributes extends Omit<IPartner, "partner_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Partner.
 */
@Table({ tableName: "partners", timestamps: false })
export default class Partner extends Model<IPartner, PartnerCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare partner_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare name: string;

    @ForeignKey(() => Region)
    @Column({ type: DataType.STRING, allowNull: false })
    declare region_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare status: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare type: string;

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

    @HasMany(() => User)
    declare users: User[];

    @HasMany(() => CustomerOrder)
    declare customerOrders: CustomerOrder[];

    @BelongsToMany(() => Item, {
        through: () => PartnerItems,
        constraints: false
    })
    declare items: Item[];

    @HasMany(() => Order)
    declare orders: Order[];

    @BelongsTo(() => Region)
    declare region: Region;

    @HasMany(() => PartnerItems, { as: "partner_items" })
    declare partnerItems: PartnerItems[];
}
