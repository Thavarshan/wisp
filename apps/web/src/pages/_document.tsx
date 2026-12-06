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
    const appearanceMatch = cookieHeader.match(/(?:^|;\s*)appearance=(light|dark|system)(?:;|$)/);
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
        </Head>
        <body>
          <Main />
          <NextScript nonce={this.props.nonce} />
        </body>
      </Html>
    );
  }
}
