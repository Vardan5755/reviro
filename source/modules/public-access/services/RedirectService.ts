export interface RedirectService
{
    resolveRedirect(params: {}): Promise<string>;
}
