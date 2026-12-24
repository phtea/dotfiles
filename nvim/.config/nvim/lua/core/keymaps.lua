vim.g.mapleader = " "

vim.keymap.set({ "n", "v" }, "<leader>y", [["+y]], { desc = "Yank: to system clipboard" })
vim.keymap.set("n", "<leader>Y", [["+y$]], { desc = "Yank: to system clipboard to EOL" })

local function copy_path(path)
	vim.fn.setreg("+", path)
	vim.notify("Copied: " .. path)
end

vim.keymap.set("n", "<leader>p", function() copy_path(vim.fn.expand("%:~:.")) end, { desc = "Copy: relative path" })
vim.keymap.set("n", "<leader>P", function() copy_path(vim.fn.expand("%:p")) end, { desc = "Copy: absolute path" })

-- Lsp
vim.keymap.set("n", "gd", function() vim.lsp.buf.definition() end, { desc = "LSP: Goto Definition", })
vim.keymap.set("n", "<leader>td", function()
	local enabled = not vim.diagnostic.is_enabled()
	vim.diagnostic.enable(enabled)
	print("Diagnostics: " .. (enabled and "ON" or "OFF"))
end, { desc = "LSP: Toggle diagnostics" })
vim.api.nvim_create_user_command("Fmt", function() vim.lsp.buf.format() end, { nargs = 0, desc = "LSP: Format buffer" })

-- Terminal apps
vim.keymap.set("n", "<leader>gl", function()
  local file = vim.fn.expand("%:.")
  vim.cmd("term lazygit --filter=" .. vim.fn.shellescape(file))
end, { desc = "Lazygit current file history" })
vim.keymap.set("n", "<leader>l", "<CMD>term lazygit<CR>", { desc = "Lazygit" })

-- Perfect.
vim.keymap.set("n", "<leader>x", ":ene|setl bt=nofile bh=wipe|0r !", { desc = "Scratch buffer + shell output" })
