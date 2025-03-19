import Item from "@config/db/models/Item";
import PartnerItems from "@config/db/models/PartnerItems";
import User from "@config/db/models/User";
import { IUser } from "@modules/user-service/services/io/IUser";
import {
    BelongsToMany,
    Column,
    DataType,
    Default,
    HasMany,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

// TODO: this is temporary, will be removed once the partner service is implemented or better place is found
export interface IPartner
{
    partner_id: string;
    name: string;
    region: string;
    created_at?: number;
    updated_at?: number;
    users?: IUser[];
}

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

    @Column({ type: DataType.STRING, allowNull: false })
    declare region: string;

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

    @BelongsToMany(() => Item, {
        through: () => PartnerItems,
        constraints: false
    })
    declare items: Item[];
}
