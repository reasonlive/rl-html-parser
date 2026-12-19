const Tag = require('./Tag');
const DeepParsingStrategy = require("./Strategy/DeepParsingStrategy");
const SimpleParsingStrategy = require("./Strategy/SimpleParsingStrategy");
class Process {

    static #stringBuffer = []; // first raw data
    static #deep = true;
    static #nestedStringBuffer = []; // exploded strings from stringBuffer
    static #resultStrings = []; // prepared tags as a strings
    static #chunk = []; // tmp

    /**
     * Get transformed tag strings
     * @param page
     * @returns {*[]}
     */
    static run(page) {
        this.parse(page);
        this.#reduceStringBuffer();
        this.#stringBuffer = this.#nestedStringBuffer = this.#chunk = [];
        return this.#resultStrings;
    }

    /**
     * Process of parsing the whole html page string
     * @param {string} page - Html string to be parsed
     * @param {boolean} deep - deep parsing including nested tags to rise them up
     * @public
     */
    static parse(page, deep = true) {
        this.#stringBuffer = deep
            ? new DeepParsingStrategy().parse(page)
            : new SimpleParsingStrategy().parse(page);

        this.#deep = deep;
    }

    static parseNested() {
        if (!this.#stringBuffer.length) {
            throw new Error("Buffer is empty");
        }

        for (let i = 0; i < this.#stringBuffer.length; i++) {
            if (this.#stringBuffer[i].startsWith('</')) {
                continue;
            }

            let tag = /\w+/imsu.exec(this.#stringBuffer[i].slice(0, 10));

            if (tag) {
                if (Tag.isNested(tag[0])) {
                    // magic is going here
                    this.#nestedStringBuffer = this.#extractNestedTags(this.#stringBuffer[i]);
                    this.#resultStrings = this.#resultStrings.concat(this.#nestedStringBuffer);
                }
                else {
                    this.#resultStrings.push(this.#stringBuffer[i]);
                }
            }
        }
    }

    static #explodeNestedString(nestedString, index = 0) {
        if (index === -1) {
            return null;
        }

        let chunk = '';
        let lastIndex = -1;

        if (nestedString.startsWith('<', index)) {
            chunk += '<';

            for (let i = index + 1; i < nestedString.length; i++) {
                if (nestedString[i] !== '<') {
                    chunk += nestedString[i];
                }
                else {
                    lastIndex = i;
                    this.#nestedStringBuffer.push(chunk);
                    break;
                }
            }
        }

        this.#explodeNestedString(nestedString, lastIndex);
    }

    static #extractNestedTags(nestedString) {
        this.#explodeNestedString(nestedString);
        return this.#nestedStringBuffer
            .filter(elem => elem.startsWith('<') && !elem.startsWith('</'))
            .map(elem => {
                const regexResult = /\w+/gimsu.exec(elem);
                return regexResult ? elem += `</${regexResult[0]}>` : elem;
            })
    }

    static #reduceStringBuffer() {
        this.#stringBuffer.forEach(string => {
            if (!string.startsWith('</')) {
                this.#resultStrings.push(string);
            }
        })
    }
}

module.exports = Process;