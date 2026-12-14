local H = require("core.helper_functions")

vim.g.mapleader = " "

vim.keymap.set("n", "<leader>w", "<C-W>", { remap = true, desc = "Window prefix remap" })

vim.keymap.set({ "n", "v" }, "<leader>y", [["+y]], { desc = "Yank: to system clipboard" })
vim.keymap.set("n", "<leader>Y", [["+y$]], { desc = "Yank: to system clipboard to EOL" })

vim.keymap.set("n", "<F1>", "<CMD>cprev<CR>", { silent = true, desc = "Quickfix: prev" })
vim.keymap.set("n", "<F2>", "<CMD>cnext<CR>", { silent = true, desc = "Quickfix: next" })

vim.keymap.set("n", "<leader>p", H.copy_relative_path, { desc = "Copy: relative path" })
vim.keymap.set("n", "<leader>P", H.copy_absolute_path, { desc = "Copy: absolute path" })

-- Lsp
vim.keymap.set("n", "gd", function() vim.lsp.buf.definition() end, { desc = "LSP: Goto Definition", })
vim.keymap.set("n", "<leader>td", H.toggle_diagnostics, { desc = "LSP: Toggle diagnostics" })
vim.api.nvim_create_user_command("Fmt", function() vim.lsp.buf.format() end, { nargs = 0, desc = "LSP: Format buffer" })

-- Terminal apps
vim.keymap.set("n", "<leader>gl", function()
  local file = vim.fn.expand("%:.")
  vim.cmd("term lazygitrs --filter=" .. vim.fn.shellescape(file))
end, { desc = "lazygitrs current file history" })
vim.keymap.set("n", "<leader>l", "<CMD>term lazygitrs<CR>", { desc = "Lazygitrs" })

-- Perfect.
vim.keymap.set("n", "<leader>x", ":ene|setl bt=nofile bh=wipe|0r !", { desc = "Scratch buffer + shell output" })
