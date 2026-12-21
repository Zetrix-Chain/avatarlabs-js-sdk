const Account = require('avatarlabs-js-account')
const Query = require("avatarlabs-js-query")
const Signer = require("avatarlabs-js-signer")
const Transaction = require("avatarlabs-js-transaction")
const PlugInWallet = require("avatarlabs-js-plugin-wallet")
const Unit = require('avatarlabs-js-unit')

class AvatarWeb {
    constructor(opts) {
        const self = this;
        self.options = opts || {}
        this.AVTRAccount = Account
        this.AVTRSigner = Signer
        this.AVTRQuery = new Query({host: opts.host})
        this.AVTRTransaction = new Transaction({host: opts.host})
        this.AVTRPlugInWallet = PlugInWallet
        this.AVTRUnit = Unit
    }
}

module.exports = AvatarWeb
