interface IPService {
    url: string;
    parseResponse: (data: any) => string;
}
declare const getPublicIP: () => Promise<string | null>;
declare const getCachedPublicIP: () => Promise<string | null>;

export { type IPService, getPublicIP as default, getCachedPublicIP, getPublicIP };
