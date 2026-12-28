local augroup = vim.api.nvim_create_augroup('phtea', { clear = true })
local autocmd = vim.api.nvim_create_autocmd

autocmd("TermOpen", {
	group = augroup,
	callback = function()
		vim.cmd [[setlocal cmdheight=0 laststatus=0 | startinsert]]
	end
})

autocmd("TermClose", {
	group = augroup,
	callback = function(e)
		vim.schedule(function() pcall(vim.api.nvim_buf_delete, e.buf, { force = true }) end) -- free terminal resources
		vim.cmd [[setlocal cmdheight=1 laststatus=3]]
	end
})

autocmd("FileType", {
	group = augroup,
	pattern = "ruby",
	callback = function(args)
		vim.diagnostic.enable(false, { bufnr = args.buf })
	end,
})
