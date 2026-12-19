const Request = require('./Request');
const Process = require('./Process');
const Tag = require('./Tag');
const Selector = require('./Selector');
const {InputDataError} = require("./Errors");
class HtmlParser {
    /**
     * Parse webpage into Tag objects
     * @param {string} link
     * @param {string} selector if selector is not provided, it returns all tags from the page
     * @returns {Promise<Tag[]>}
     */
    static async parse(link, selector = '') {
        let page = await Request.get(link);
        if (page) {
            page = page.trim();
        }

        if (Request.isHtml(page)) {
            const tags = Process
                .run(page)
                .map(string => Tag.fromString(string));

            if (selector) {
                return this.find(selector, tags);
            }
            else {
                return tags;
            }
        }
        else {
            throw new InputDataError('Provided URL is incorrect or HTML page is doesn\'t exist');
        }
    }

    /**
     * Find all tags by selector string
     * @param {string} selector
     * @param {Tag[]} tags
     * @returns Tag[]|[]
     */
    static find(selector, tags = []) {
        const parsedSelector = Selector.parseSelectorString(selector);

        return tags.filter(tag => {
            if (parsedSelector.tag && parsedSelector.tag === tag.getName()) {

                if (parsedSelector.attribute?.name) {
                    if (parsedSelector.attribute.value && tag.getAttribute(parsedSelector.attribute.name)) {
                        return parsedSelector.attribute.handler(tag.getAttribute(parsedSelector.attribute.name));
                    }
                    else {
                        return !!tag.getAttribute(parsedSelector.attribute.name);
                    }
                }
                else {
                    return parsedSelector.tag === tag.getName();
                }
            }

            return false;
        })
    }
}

module.exports = HtmlParser;