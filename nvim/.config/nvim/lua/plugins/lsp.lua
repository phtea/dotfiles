vim.lsp.enable({
	"pyright", "solargraph", "clangd",
	"lua_ls", "gopls", "rust_analyzer",
	"arduino_language_server", "zls",
})

vim.diagnostic.config({ virtual_text = true })

vim.opt.completeopt = { "menuone", "noinsert", "popup", "fuzzy" }
