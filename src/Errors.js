/**
 * Class for catching internal errors
 */
class ParserError extends Error {
    static UNKNOWN = 0;
    static ECONN = 1;
    static INPUT = 2;
    /**
     * @param {Object|null} error - Caused error
     * @param {string|null} message - Custom message
     * @returns {ParserError}
     */
    constructor(error, message = null) {
        super(message);
        this.name = this.constructor.name;
        Error.captureStackTrace(this, this.constructor);

        if (error) {
            const errorProperties = {...error};

            for (let prop in errorProperties) {
                this[prop] = errorProperties[prop];
            }

            switch (this.code) {
                case 'EAI_AGAIN':
                case 'EHOSTUNREACH':
                case 'ETIMEDOUT':
                    this.code = this.constructor.ECONN;
                    this.message = `${this.hostname ?? 'Web source'} is not available, check your internet connection`;
                    break;

                case 'UNABLE_TO_VERIFY_LEAF_SIGNATURE':
                    this.message = `${this.message}, check the domain name of the website`;
                    break;

                default:
                    this.code = this.constructor.UNKNOWN;
                    this.message = `Unknown error\n${this.stack}`;
            }
        }

        return this;
    }
}
exports.ParserError = ParserError;

class InternetConnectionError extends ParserError {
    constructor(error) {
        super(error);
        this.code = ParserError.ECONN;
    }
}

/**
 * Class for catching input data errors from using side
 */
class InputDataError extends ParserError {
    constructor(message) {
        super(null, message);
        this.code = ParserError.INPUT;
    }
}
exports.InputDataError  = InputDataError;