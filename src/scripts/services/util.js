/** Class for utility functions */
export default class Util {
  /**
   * Extend an array just like JQuery's extend.
   * @returns {object} Merged objects.
   */
  static extend() {
    for (let i = 1; i < arguments.length; i++) {
      for (let key in arguments[i]) {
        if (Object.prototype.hasOwnProperty.call(arguments[i], key)) {
          if (key === '__proto__' || key === 'constructor') {
            continue; // Prevent prototype pollution
          }

          if (
            typeof arguments[0][key] === 'object' &&
            typeof arguments[i][key] === 'object'
          ) {
            this.extend(arguments[0][key], arguments[i][key]);
          }
          else {
            arguments[0][key] = arguments[i][key];
          }
        }
      }
    }
    return arguments[0];
  }

  /**
   * Retrieve true string from HTML encoded string.
   * @param {string} input Input string.
   * @returns {string} Output string.
   */
  static htmlDecode(input) {
    var dparser = new DOMParser().parseFromString(input, 'text/html');
    return dparser.documentElement.textContent;
  }

  /**
   * Sanitize WebVTT cue text. Tags that are not allowed are removed, but their text is kept.
   * @param {string} text WebVTT cue text, not trustworthy.
   * @param {string[]} allowedTags Names of WebVTT tags to keep. Attributes are never kept except for the language.
   * @returns {string} Safe HTML.
   */
  static sanitizeCueText(text, allowedTags) {
    // Template content is inert, so no scripts or event handlers will run while parsing
    const template = document.createElement('template');
    template.innerHTML = text
      .replace(/<(?:\d+:)?\d\d:\d\d\.\d{3}>/g, '') // Timestamps are not valid HTML tags and would become text
      .replace(/<(\w+)\.[^\s>]*/g, '<$1'); // Classes would become part of the tag name, e.g. <b.loud>

    // Building new elements instead of cleaning the parsed ones, so nothing unexpected can be left
    const copyAllowed = (source, target) => {
      source.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          target.append(node.textContent);
          return;
        }

        if (!allowedTags.includes(node.localName)) {
          copyAllowed(node, target);
          return;
        }

        const element = document.createElement(node.localName === 'lang' ? 'span' : node.localName);
        if (node.localName === 'lang') {
          const languageCode = node.attributes[0]?.name ?? ''; // <lang en-GB> has no attribute value
          if (/^[a-z]{2,8}(-[a-z0-9]{1,8})*$/.test(languageCode)) {
            element.setAttribute('lang', languageCode);
          }
        }

        copyAllowed(node, element);
        target.append(element);
      });
    };

    const container = document.createElement('div');
    copyAllowed(template.content, container);

    return container.innerHTML;
  }

  /**
   * Format language tag (RFC 5646). Assuming "language-coutry". No validation.
   * Cmp. https://tools.ietf.org/html/rfc5646
   * @param {string} languageCode Language tag.
   * @returns {string} Formatted language tag.
   */
  static formatLanguageCode(languageCode) {
    if (typeof languageCode !== 'string') {
      return languageCode;
    }

    /*
     * RFC 5646 states that language tags are case insensitive, but
     * recommendations may be followed to improve human interpretation
     */
    const segments = languageCode.split('-');
    segments[0] = segments[0].toLowerCase(); // ISO 639 recommendation
    if (segments.length > 1) {
      segments[1] = segments[1].toUpperCase(); // ISO 3166-1 recommendation
    }
    languageCode = segments.join('-');

    return languageCode;
  }

  /**
   * Convert time in milliseconds to timecode.
   * @param {number} seconds The time in milliSeconds.
   * @returns {string|undefined} The humanized timecode.
   */
  static toTimecode(seconds) {
    if (typeof seconds !== 'number' || seconds < 0) {
      return;
    }

    seconds = Math.floor(seconds); // Ignore ms

    // eslint-disable-next-line no-magic-numbers
    const hours = Math.floor(seconds / 3600);
    // eslint-disable-next-line no-magic-numbers
    seconds -= hours * 3600;

    // eslint-disable-next-line no-magic-numbers
    const minutes = Math.floor(seconds / 60);
    // eslint-disable-next-line no-magic-numbers
    seconds -= minutes * 60;

    let timecode = '';
    if (hours > 0) {
      timecode = `${hours}:`;
    }
    // eslint-disable-next-line no-magic-numbers
    timecode += (hours > 0 && minutes < 10) ? `0${minutes}:` : `${minutes}:`;
    // eslint-disable-next-line no-magic-numbers
    timecode += (seconds < 10) ? `0${seconds}` : `${seconds}`;

    return timecode;
  }

  /**
   * Decode HTML entities and strip HTML tags until none are left, so the result is safe as text and as HTML.
   * @param {string} input Text, may contain HTML and HTML entities.
   * @returns {string} Plain text.
   */
  static toPlainText(input) {
    if (typeof input !== 'string') {
      return '';
    }

    // Template content is inert, so no scripts or event handlers will run while parsing
    const template = document.createElement('template');

    let text = input;
    let previousText;
    do {
      previousText = text;
      template.innerHTML = previousText;
      text = template.content.textContent;
    } while (text !== previousText);

    return text;
  }
}
