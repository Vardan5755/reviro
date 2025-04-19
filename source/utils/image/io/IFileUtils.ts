export type ImageEntity = { image?: string } & Record<string, any>;

export type IFilePath = {
    absolutePath: string;
    relativePath: string;
};

export enum IDirectoryTypes
{
    MOUNTED = "MOUNTED",
    ASSETS = "ASSETS",
}
