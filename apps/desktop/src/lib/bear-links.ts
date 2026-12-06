/** Where Bear Agent lives on the web: the community, the source and its releases. */
export const BEAR_DISCORD_URL = 'https://discord.gg/WQxUfj9X5x'
export const BEAR_REPO_URL = 'https://github.com/RPxGoon/bear-agent'
export const BEAR_RELEASES_URL = `${BEAR_REPO_URL}/releases`
export const BEAR_ISSUES_URL = `${BEAR_REPO_URL}/issues`
/** The docs ship in the repository (website/docs); GitHub renders them. */
export const bearDocsUrl = (path: string): string => `${BEAR_REPO_URL}/blob/main/website/docs/${path}`
