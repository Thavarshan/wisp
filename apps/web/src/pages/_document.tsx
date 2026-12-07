import Document, {
  Head,
  Html,
  Main,
  NextScript,
  type DocumentContext,
  type DocumentInitialProps,
} from 'next/document';

type Props = DocumentInitialProps & { nonce: string; appearance: string };

export default class WispDocument extends Document<Props> {
  static async getInitialProps(ctx: DocumentContext): Promise<Props> {
    const initialProps = await Document.getInitialProps(ctx);
    const nonceHeader = ctx.req?.headers['x-nonce'];
    const nonce = Array.isArray(nonceHeader) ? nonceHeader[0] : nonceHeader;
    const cookieHeader = ctx.req?.headers.cookie ?? '';
    const appearanceMatch = cookieHeader.match(
      /(?:^|;\s*)appearance=(light|dark|system)(?:;|$)/,
    );
    const appearance = appearanceMatch?.[1] ?? 'system';
    return { ...initialProps, nonce: nonce ?? '', appearance };
  }

  render() {
    return (
      <Html
        lang="en"
        className={
          this.props.appearance === 'dark'
            ? 'dark'
            : this.props.appearance === 'light'
              ? 'light'
              : undefined
        }
      >
        <Head>
          <meta name="theme-color" content="#f8f9fc" />
          <meta name="referrer" content="no-referrer" />
          <link rel="icon" href="/favicon.ico" sizes="any" />
          <link
            rel="icon"
            type="image/png"
            sizes="32x32"
            href="/favicon-32x32.png"
          />
          <link
            rel="icon"
            type="image/png"
            sizes="16x16"
            href="/favicon-16x16.png"
          />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <link rel="manifest" href="/site.webmanifest" />
        </Head>
        <body>
          <Main />
          <NextScript nonce={this.props.nonce} />
        </body>
      </Html>
    );
  }
}
