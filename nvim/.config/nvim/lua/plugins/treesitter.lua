local languages = { "lua", "python", "bash", "vim", "javascript", "typescript", "json", "yaml", "markdown", "ruby", "go" }

local ts = require("nvim-treesitter")
ts.install(languages)

vim.api.nvim_create_autocmd("PackChanged", {
	callback = function(ev)
		if ev.data.kind == "update" and ev.data.spec.name == "nvim-treesitter" then
			vim.cmd.TSUpdate()
		end
	end,
})

vim.api.nvim_create_autocmd("FileType", {
	callback = function(ev)
		local lang = vim.treesitter.language.get_lang(ev.match)
		if not vim.list_contains(languages, lang) then return end
		if not vim.treesitter.language.add(lang) then return end

		vim.treesitter.start(ev.buf, lang)
		if vim.treesitter.query.get(lang, "indents") then
			vim.bo[ev.buf].indentexpr = ts.indentexpr
		end
	end,
})
