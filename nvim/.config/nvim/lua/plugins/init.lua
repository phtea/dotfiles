vim.pack.add({
	"https://github.com/folke/snacks.nvim",
	"https://github.com/lewis6991/gitsigns.nvim",
	{ src = "https://github.com/nvim-treesitter/nvim-treesitter", version = "main" },
	"https://github.com/azabiong/vim-highlighter",
	"https://github.com/wurli/visimatch.nvim",
	"https://github.com/neovim/nvim-lspconfig",
	"https://github.com/stevearc/oil.nvim",
	"https://github.com/Mofiqul/vscode.nvim",
})

require("plugins.snacks")
require("plugins.gitsigns")
require("plugins.treesitter")
require("plugins.lsp")
require("plugins.oil")

vim.keymap.set("n", "n", "<CMD>call HiSearch('n')<CR>", { desc = "Vim-highlighter: Next" })
vim.keymap.set("n", "N", "<CMD>call HiSearch('N')<CR>", { desc = "Vim-highlighter: Previous" })

require("visimatch").setup({
	chars_lower_limit = 3, -- trigger when 3 chars selected minimum
	buffers = "current",
})

vim.cmd[[colorscheme vscode]]
